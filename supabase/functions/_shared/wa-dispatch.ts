// Worker de envio (puro): retira um lote pequeno da fila, envia pelo gateway e registra o resultado.
// Regras: só quem tem opt-in (a fila já filtra), 409 NO_OPT_IN nunca é reenviado, erros passageiros reagendam com espera crescente,
// 429/401 param o lote. Ritmo (regras do operador, 16/12/2026): (1) nunca disparos simultâneos, uma pessoa a cada 60 a 90 s,
// somando todas as filas (vaga reservada no banco, wa_pace_reserve); (2) espera aleatória de 3 a 5,5 s antes de cada mensagem.
// (3) nada de mídia: só texto, sempre pela fila do gateway.
import { WaGatewayError } from "./wa-gateway.ts";

export type ClaimedItem = { event_id: string; user_id: string; kind: string; phone: string | null; title: string; code: string; attempts: number; body?: string | null };
export type MarkStatus = "enviado" | "pendente" | "revogado" | "falhou";
/** O que o worker precisa de cada item; avisos ao convidado (ClaimedItem) e ao anfitrião (wa-host.ts) usam o mesmo laço. */
export type SendableItem = { phone: string | null; attempts: number };
export type DispatchDeps<T extends SendableItem = ClaimedItem> = {
  enabled: () => Promise<boolean>;
  claim: (limit: number, hourlyCap: number) => Promise<T[]>;
  send: (i: { phone: string; text: string }) => Promise<{ id: string }>;
  mark: (item: T, status: MarkStatus, extra: { gatewayId?: string; error?: string; retryInS?: number }) => Promise<void>;
  /** registra a saída (optin.revoked) quando o gateway diz que a pessoa não tem opt-in */
  revoke: (item: T) => Promise<void>;
  /** texto da mensagem (padrão: aviso de revelação ao convidado); null = tipo desconhecido */
  build?: (item: T, origin: string) => string | null | Promise<string | null>;
  sleep: (ms: number) => Promise<void>;
  /** ritmo único entre todas as filas: espera até a próxima vaga (ms) e reserva a vaga; null = a vaga não cabe nesta rodada */
  pace?: { waitMs: () => Promise<number>; reserve: (maxWaitMs: number) => Promise<number | null> };
  /** espera aleatória antes de cada mensagem (padrão: 3 a 5,5 s) */
  jitterMs?: () => number;
  siteOrigin: string;
  batch: number;
  hourlyCap: number;
  maxAttempts: number;
};
export type DispatchReport = { sent: number; retried: number; failed: number; revoked: number; stoppedEarly: boolean; skipped?: "desligado" | "ritmo" };

/** Regra 2: 3 a 5,5 s, sorteado a cada mensagem. */
export const jitterMs = (rnd: () => number = Math.random): number => 3000 + Math.round(rnd() * 2500);
/** Maior espera por uma vaga dentro de uma rodada (o pg_cron chama a cada minuto e corta a conexão em 20 s). */
export const PACE_MAX_WAIT_MS = 12_000;

const clean = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);

export function buildMessage(i: ClaimedItem, origin = ""): string | null {
  if (i.kind.startsWith("aviso_")) {
    // aviso do anfitrião (painel → Aviso, "também pelo WhatsApp"); sem texto não há o que mandar
    const body = clean(i.body ?? "", 300);
    if (!body) return null;
    return `📣 Aviso de "${clean(i.title, 60)}":\n${body}\n\nAbrir o evento: ${origin}/e/${i.code}/agora\n\nPara parar de receber avisos, responda SAIR.`;
  }
  if (i.kind !== "revealed") return null;
  return `Suas fotos de "${clean(i.title, 60)}" foram reveladas no Revela! 🎉\nVeja o álbum: ${origin}/e/${i.code}/agora\n\nPara parar de receber avisos, responda SAIR.`;
}

export async function runDispatch<T extends SendableItem = ClaimedItem>(d: DispatchDeps<T>): Promise<DispatchReport> {
  const r: DispatchReport = { sent: 0, retried: 0, failed: 0, revoked: 0, stoppedEarly: false };
  if (!(await d.enabled())) return { ...r, skipped: "desligado" };
  // com ritmo: uma pessoa por rodada, e só se a próxima vaga couber nela (senão a próxima rodada tenta)
  if (d.pace && (await d.pace.waitMs()) > PACE_MAX_WAIT_MS) return { ...r, skipped: "ritmo" };
  const items = await d.claim(d.pace ? 1 : d.batch, d.hourlyCap);

  for (let n = 0; n < items.length; n++) {
    const it = items[n];
    if (!it.phone) { await d.mark(it, "revogado", { error: "sem_telefone" }); r.revoked++; continue; }
    const text = d.build ? await d.build(it, d.siteOrigin) : buildMessage(it as unknown as ClaimedItem, d.siteOrigin);
    if (!text) { await d.mark(it, "falhou", { error: "tipo_desconhecido" }); r.failed++; continue; }
    if (d.pace) {
      const wait = await d.pace.reserve(PACE_MAX_WAIT_MS);
      if (wait === null) { await d.mark(it, "pendente", { error: "ritmo", retryInS: 60 }); r.retried++; break; }
      if (wait > 0) await d.sleep(wait);
    }
    await d.sleep((d.jitterMs ?? jitterMs)());
    try {
      const res = await d.send({ phone: it.phone, text });
      await d.mark(it, "enviado", { gatewayId: res.id });
      r.sent++;
    } catch (e) {
      const code = e instanceof WaGatewayError ? e.code : "unavailable";
      if (code === "no_optin") {
        await d.mark(it, "revogado", { error: "no_optin" });
        await d.revoke(it);
        r.revoked++;
        continue;
      }
      if (it.attempts >= d.maxAttempts) { await d.mark(it, "falhou", { error: code }); r.failed++; }
      else { await d.mark(it, "pendente", { error: code, retryInS: Math.min(it.attempts * 300, 3600) }); r.retried++; }
      if (code === "rate_limited" || code === "unauthorized") { r.stoppedEarly = true; break; }
    }
  }
  return r;
}
