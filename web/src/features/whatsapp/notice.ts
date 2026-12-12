/**
 * Avisos do evento pelo WhatsApp (painel → Aviso). O anfitrião só vê quantos convidados deram o ok, nunca os números;
 * as RPCs conferem que é o anfitrião e põem o texto na mesma fila (e no mesmo teto por hora) dos avisos de revelação.
 */
import { browserSupabase } from "@/lib/supabase/client";
import { backendMode } from "@/lib/supabase/env";

/** O gateway manda até 55 por hora (somando todos os eventos); acima disso o aviso chega aos poucos. */
export const WA_HOURLY_CAP = 55;

export type NoticeLast = { total: number; sent: number; pending: number; cancelled: number };
export type NoticeAudience = { enabled: boolean; optedIn: number; last: NoticeLast | null };

const int = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.trunc(v)) : 0);

/** `null` fora do modo nuvem ou se a leitura falhar: a opção some em vez de quebrar a tela. */
export async function getNoticeAudience(eventId: string): Promise<NoticeAudience | null> {
  if (backendMode() !== "supabase") return null;
  const { data, error } = await browserSupabase().rpc("whatsapp_notice_audience", { p_event: eventId });
  if (error || !data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const l = d.last && typeof d.last === "object" ? (d.last as Record<string, unknown>) : null;
  return {
    enabled: d.enabled === true,
    optedIn: int(d.optedIn),
    last: l ? { total: int(l.total), sent: int(l.sent), pending: int(l.pending), cancelled: int(l.cancelled) } : null,
  };
}

/** Enfileira o aviso para quem deu o ok (`at` em ms; sem `at` = agora). Devolve quantos vão receber. */
export async function sendNoticeWhatsapp(eventId: string, text: string, at?: number): Promise<number> {
  const { data, error } = await browserSupabase().rpc("whatsapp_send_notice", {
    p_event: eventId, p_text: text, p_at: at ? new Date(at).toISOString() : null,
  });
  if (error) throw new Error(error.message);
  return int(data);
}

/** Cancela o que ainda não saiu (aviso apagado ou trocado). */
export async function cancelNoticeWhatsapp(eventId: string): Promise<void> {
  if (backendMode() !== "supabase") return;
  const { error } = await browserSupabase().rpc("whatsapp_cancel_notices", { p_event: eventId });
  if (error) throw new Error(error.message);
}

/** Linha de apoio do último envio: "12 de 20 enviados · 8 na fila". */
export function lastNoticeLine(l: NoticeLast | null): string | undefined {
  if (!l || l.total === 0) return undefined;
  const live = l.total - l.cancelled;
  if (live <= 0) return "Último aviso pelo WhatsApp: cancelado";
  const parts = [`${l.sent} de ${live} enviado${live === 1 ? "" : "s"}`];
  if (l.pending > 0) parts.push(`${l.pending} na fila`);
  return `Último aviso pelo WhatsApp: ${parts.join(" · ")}`;
}
