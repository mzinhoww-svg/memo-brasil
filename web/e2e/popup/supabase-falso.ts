import type { Page } from "@playwright/test";

/** Endereço que não existe: tudo o que o app pede a ele é respondido aqui. Tem de ser o mesmo do build (ver playwright.popup.config.ts). */
const URL_FALSA = "http://127.0.0.1:55999";
export const EVENTO = "11111111-1111-4111-8111-111111111111";
const ANFITRIAO = "22222222-2222-4222-8222-222222222222";
export const CHECKOUT = `/painel/${EVENTO}/checkout-validapay`;
export const PAINEL = `/painel/${EVENTO}`;

export interface Banco {
  /** Convidados que já entraram, sem contar o anfitrião. */
  convidados: number;
  /** Sem a migração do popup, `upsell_open` e `upsell_mark` respondem 404. */
  migrado: boolean;
  /** Tempo de resposta de `upsell_open`. */
  demora: number;
  /** Linhas de `upsell_prompts`: tipo do popup e a escolha. */
  vistos: Map<string, string | null>;
  /** Tudo o que o app pediu, na ordem: "upsell_open:limite", "payments_quote:ate50"... */
  pedidos: string[];
}

const hora = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
const PLANOS = [["gratis", "Grátis", 10, 10, 0], ["ate50", "Até 50 convidados", 50, 36, 990], ["ate150", "Até 150 convidados", 150, 36, 2990]]
  .map(([code, name, maxGuests, maxShots, priceCents]) => ({ code, name, maxGuests, maxShots, priceCents, isFree: priceCents === 0, features: [] }));
const plano = (code: string, amountCents: number, maxGuests: number) => ({ code, amountCents, maxGuests, maxShots: 36 });

const usuario = {
  id: ANFITRIAO, aud: "authenticated", role: "authenticated", email: "ana@example.test", is_anonymous: false,
  user_metadata: { full_name: "Ana Teste" }, app_metadata: {}, identities: [], created_at: hora(-48),
};
const evento = {
  id: EVENTO, code: "ANALEO", title: "15 anos da Duda", category: "festa", host_id: ANFITRIAO, host_name: "Ana", start_at: hora(-1), duration_hours: 8, ended_at: null,
  camera_style: "aniversario", film_look: "filme35", reveal_enabled: true, reveal_at: hora(24), reveal_anchor: "data", reveal_offset_days: 0, reveal_status: "pendente", revealed_at: null,
  timezone: "America/Sao_Paulo", capacity: 10, shots_per_person: 10, everyone_sees_all: true, guest_download_high: true, reactions_enabled: true, palette: "salvia", event_font: "vibes",
  moments: [], tables: 0, notice: null, place: null, version: 1, retention_policy: null, created_at: hora(-2), event_themes: null,
};

function rpc(banco: Banco, nome: string, args: Record<string, string>): { status?: number; body: unknown } {
  switch (nome) {
    case "upsell_open": {
      if (!banco.migrado) return { status: 404, body: { code: "PGRST202", message: "função não existe" } };
      if (banco.vistos.has(args.p_kind) || (args.p_kind === "antes_de_pagar" && banco.vistos.size > 0)) return { body: null };
      const comum = { kind: args.p_kind, from: plano("ate50", 990, 50), laterCents: 2000, expiresAt: "2026-12-26T13:00:00+00:00" };
      return { body: args.p_kind === "limite"
        ? { ...comum, to: { ...plano("ate150", 2392, 150), listCents: 2990 }, gift: false, current: { maxGuests: 10, maxShots: 10 } }
        : { ...comum, to: { ...plano("ate150", 1990, 150), listCents: 2990 }, gift: true } };
    }
    case "upsell_mark":
      if (!banco.migrado) return { status: 404, body: { code: "PGRST202", message: "função não existe" } };
      if (args.p_step === "visto") { if (!banco.vistos.has(args.p_kind)) banco.vistos.set(args.p_kind, null); }
      else if (!banco.vistos.get(args.p_kind)) banco.vistos.set(args.p_kind, args.p_step);
      return { body: null };
    case "payments_quote": {
      const cheio = PLANOS.find((p) => p.code === args.p_plan)!.priceCents as number;
      const amountCents = args.p_plan === "ate150" ? (banco.vistos.has("limite") ? 2392 : 1990) : cheio;
      return { body: { planCode: args.p_plan, fromPlanCode: null, amountCents, payable: true, reason: "ok",
        ...(amountCents < cheio ? { listCents: cheio, discountPct: Math.round((1 - amountCents / cheio) * 100), offerExpiresAt: hora(48) } : {}) } };
    }
    case "event_upgrade_offer": return { body: { kind: "boas_vindas", percent: 33, listCents: 2990, amountCents: 1990, expiresAt: hora(48) } };
    case "list_public_plans": return { body: PLANOS };
    case "list_public_pose_packs": case "list_comments_for_moderation": return { body: [] };
    case "effective_entitlement": return { body: [{ plan_code: "gratis", source: "gratis" }] };
    case "event_current_plan": return { body: PLANOS[0] };
    case "event_counts": return { body: { mine: 0, total: 0 } };
    default: return { body: null };
  }
}

/** Anfitriã logada, com um evento no grátis, num Supabase de mentira que lembra o que o popup marcou. */
export async function supabaseFalso(page: Page, inicial: Partial<Banco> = {}): Promise<Banco> {
  const banco: Banco = { convidados: 3, migrado: true, demora: 0, vistos: new Map(), pedidos: [], ...inicial };
  const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const expira = Math.floor(Date.now() / 1000) + 3600;
  const sessao = { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: ANFITRIAO, role: "authenticated", exp: expira })}.x`, refresh_token: "x", token_type: "bearer", expires_in: 3600, expires_at: expira, user: usuario };
  await page.context().addCookies([{ name: "sb-127-auth-token", value: `base64-${b64(sessao)}`, domain: "127.0.0.1", path: "/" }]);

  await page.route(`${URL_FALSA}/**`, async (route) => {
    const req = route.request(), caminho = new URL(req.url()).pathname, corpo = req.postData();
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    const responder = (body: unknown, status = 200) => route.fulfill({ status, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify(body) });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const args = corpo && corpo.startsWith("{") ? JSON.parse(corpo) as Record<string, string> : {};
    if (caminho === "/auth/v1/user") return responder(usuario);
    if (caminho === "/functions/v1/payments-validapay") {
      return responder(args.action === "config" ? { enabled: true, environment: "production", publicId: null, requires3DS: true } : { order: null });
    }
    if (caminho.startsWith("/rest/v1/rpc/")) {
      const nome = caminho.slice("/rest/v1/rpc/".length);
      banco.pedidos.push([nome, args.p_kind ?? args.p_plan, args.p_step].filter(Boolean).join(":"));
      if (nome === "upsell_open" && banco.demora) await new Promise((r) => setTimeout(r, banco.demora));
      const { status, body } = rpc(banco, nome, args);
      return responder(body, status);
    }
    const um = (req.headers()["accept"] ?? "").includes("vnd.pgrst.object");
    if (caminho === "/rest/v1/events") return responder(um ? evento : [evento]);
    if (caminho === "/rest/v1/participants") {
      return responder(Array.from({ length: banco.convidados }, (_, i) => ({ event_id: EVENTO, user_id: `33333333-3333-4333-8333-3333333333${String(i).padStart(2, "0")}`, name: `Convidado ${i + 1}`, joined_at: hora(-1), blocked_at: null, table_label: null })));
    }
    if (caminho === "/rest/v1/profiles") return responder(um ? { display_name: "Ana", created_at: usuario.created_at } : [{ display_name: "Ana", created_at: usuario.created_at }]);
    return responder([]);
  });
  return banco;
}

export const pedidosDoPopup = (banco: Banco) => banco.pedidos.filter((p) => p.startsWith("upsell_"));
