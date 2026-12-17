/**
 * Login do anfitrião pelo WhatsApp (cliente). A pessoa digita o número, abre o WhatsApp com a mensagem pronta e envia; esta tela
 * pergunta à Edge Function `whatsapp-login` se a mensagem chegou e troca o pedido por uma sessão (link mágico emitido no servidor).
 * O front nunca fala com o gateway. O segredo do pedido fica só nesta aba (sessionStorage), para sobreviver à ida ao WhatsApp.
 */
import { browserSupabase } from "@/lib/supabase/client";
import { backendMode } from "@/lib/supabase/env";

export type LoginStart = { requestId: string; secret: string; waLink: string; expiresAt: number };
export type LoginPoll = "pendente" | "expirado" | "outro_numero" | "invalido" | "ok";
export type LoginErrorKind = "telefone" | "muitas" | "indisponivel" | "rede";

export class LoginWhatsappError extends Error {
  constructor(readonly kind: LoginErrorKind) {
    super(kind);
    this.name = "LoginWhatsappError";
  }
}

const TTL_MS = 15 * 60_000;
const KEY = "revela.login-wa";

/** O recurso está ligado? Fora da nuvem, ou se a leitura falhar, não (as telas mostram só o Google). */
export async function loginWhatsappAvailable(): Promise<boolean> {
  if (backendMode() !== "supabase") return false;
  try {
    const { data, error } = await browserSupabase().rpc("login_whatsapp_available");
    return !error && data === true;
  } catch {
    return false;
  }
}

/** "(65) 99999-1111" → "5565999991111"; inválido → null. Mesma regra do servidor. */
export function normalizeBrPhone(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  if (/^55[1-9][0-9][0-9]{8,9}$/.test(d)) return d;
  if (/^0?[1-9][0-9][0-9]{8,9}$/.test(d)) return `55${d.replace(/^0/, "")}`;
  return null;
}

/** Máscara enquanto digita: (65) 99999-1111. Aceita colar com +55. */
export function maskBrPhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  d = d.replace(/^0/, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  const ddd = d.slice(0, 2), rest = d.slice(2);
  const cut = rest.length > 8 ? 5 : 4;
  return rest.length <= cut ? `(${ddd}) ${rest}` : `(${ddd}) ${rest.slice(0, cut)}-${rest.slice(cut)}`;
}

/** Número e texto do link wa.me, para quem precisa copiar à mão (WhatsApp não abriu, outro aparelho). */
export function parseWaLink(link: string): { number: string; text: string } | null {
  try {
    const u = new URL(link);
    const number = u.pathname.replace(/\D/g, "");
    const text = u.searchParams.get("text") ?? "";
    return number ? { number, text } : null;
  } catch {
    return null;
  }
}

export async function startLogin(phone: string, marketing: boolean, now = Date.now()): Promise<LoginStart> {
  const r = await browserSupabase().functions.invoke("whatsapp-login", { body: { action: "start", phone, marketing } });
  if (r.error) {
    const status = (r.error as { context?: { status?: number } }).context?.status;
    if (status === 400) throw new LoginWhatsappError("telefone");
    if (status === 429) throw new LoginWhatsappError("muitas");
    if (status === 502 || status === 503 || status === 404) throw new LoginWhatsappError("indisponivel");
    throw new LoginWhatsappError("rede");
  }
  const d = (r.data ?? {}) as Record<string, unknown>;
  if (typeof d.requestId !== "string" || typeof d.secret !== "string" || typeof d.waLink !== "string" || !/^https:\/\/wa\.me\//.test(d.waLink)) {
    throw new LoginWhatsappError("indisponivel");
  }
  const server = typeof d.expiresAt === "string" ? Date.parse(d.expiresAt) : NaN;
  const s: LoginStart = { requestId: d.requestId, secret: d.secret, waLink: d.waLink, expiresAt: Number.isFinite(server) ? Math.min(server, now + TTL_MS) : now + TTL_MS };
  return s;
}

/** Pergunta se a mensagem chegou. "ok" já deixa a sessão aberta neste navegador. */
export async function pollLogin(s: Pick<LoginStart, "requestId" | "secret">): Promise<LoginPoll> {
  const r = await browserSupabase().functions.invoke("whatsapp-login", { body: { action: "poll", requestId: s.requestId, secret: s.secret } });
  if (r.error) throw new LoginWhatsappError("rede");
  const d = (r.data ?? {}) as Record<string, unknown>;
  const st = ["pendente", "expirado", "outro_numero", "invalido", "ok"].includes(String(d.status)) ? (d.status as LoginPoll) : "invalido";
  if (st !== "ok") return st;
  if (typeof d.tokenHash !== "string") return "invalido";
  const { error } = await browserSupabase().auth.verifyOtp({ token_hash: d.tokenHash, type: "magiclink" });
  if (error) throw new LoginWhatsappError("rede");
  return "ok";
}

/** Resultado do link logado das mensagens: `ok` já abriu a sessão; o resto manda entrar de novo. */
export type LinkResult = { status: "ok" | "entrar"; path: string };

const safePath = (p: unknown) => (typeof p === "string" && p.startsWith("/") && !p.startsWith("//") ? p : "/eventos");

/** /entrar/link/<chave>: gasta a chave (uso único) e abre a sessão. Vencida, usada, inválida ou erro: pedir para entrar de novo. */
export async function consumeLoginLink(token: string): Promise<LinkResult> {
  try {
    const r = await browserSupabase().functions.invoke("whatsapp-login", { body: { action: "link", token } });
    const d = (r.data ?? {}) as Record<string, unknown>;
    const path = safePath(d.path);
    if (r.error || d.status !== "ok" || typeof d.tokenHash !== "string") return { status: "entrar", path };
    const { error } = await browserSupabase().auth.verifyOtp({ token_hash: d.tokenHash, type: "magiclink" });
    return { status: error ? "entrar" : "ok", path };
  } catch {
    return { status: "entrar", path: "/eventos" };
  }
}

/** Pedido em andamento desta aba (a ida ao WhatsApp pode recarregar a página no celular). */
export type Pending = LoginStart & { phone: string };
export function savePending(p: Pending | null): void {
  try {
    if (p) sessionStorage.setItem(KEY, JSON.stringify(p));
    else sessionStorage.removeItem(KEY);
  } catch { /* modo privado: segue só em memória */ }
}
export function loadPending(now = Date.now()): Pending | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Pending;
    if (typeof p?.requestId !== "string" || typeof p.secret !== "string" || typeof p.waLink !== "string" || typeof p.expiresAt !== "number" || p.expiresAt < now) return null;
    return p;
  } catch {
    return null;
  }
}
