// Login do anfitrião pelo WhatsApp (lógica pura; a cola Deno fica em whatsapp-login/index.ts).
// A pessoa digita o número, abre o WhatsApp com a mensagem pronta e envia; o gateway confirma por webhook (subject `login.<pedido>`).
// A tela pergunta de tempos em tempos e, confirmado, troca o pedido por uma sessão. Nenhuma mensagem NOSSA precisa sair para o login
// acontecer: a fila lenta (uma pessoa a cada 60 a 90 s) não segura ninguém na porta.
// O segredo do pedido só fica no navegador que começou; aqui ele vira SHA-256. Nunca registra telefone, segredo nem link.
import { WaGatewayError } from "./wa-gateway.ts";
import { newReturnToken, sha256Hex, UUID_RE } from "./wa-optin.ts";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const LOGIN_SUBJECT_RE = new RegExp(`^login\\.(${UUID})$`, "i");
const SECRET_RE = /^[A-Za-z0-9_-]{43}$/;

export const loginSubjectId = (requestId: string) => `login.${requestId}`;
export function parseLoginSubject(s: unknown): { requestId: string } | null {
  if (typeof s !== "string" || s.length > 120) return null;
  const m = LOGIN_SUBJECT_RE.exec(s);
  return m ? { requestId: m[1].toLowerCase() } : null;
}

/** "(65) 99999-0000", "+55 65 99999 0000", "065…" → 5565999990000; inválido → null (mesma regra de normalize_br_phone no banco). */
export function normalizeBrPhone(raw: unknown): string | null {
  const d = String(raw ?? "").replace(/\D/g, "");
  if (/^55[1-9][0-9][0-9]{8,9}$/.test(d)) return d;
  if (/^0?[1-9][0-9][0-9]{8,9}$/.test(d)) return `55${d.replace(/^0/, "")}`;
  return null;
}

/** A mensagem que a PESSOA envia (≤ 300, com {{code}}). Diz o que ela quer: entrar e receber os avisos do evento. */
export const LOGIN_TEMPLATE = "Quero entrar no Revela e receber os avisos do meu evento. Código: {{code}}";

/** Resposta do bot (sai pela fila do gateway; o login não espera por ela). Avisa a pessoa do acesso e dá a saída. */
export function loginReplyText(origin: string): string {
  // sem link de propósito: a tela que pediu o login já entra sozinha (e mensagem sem link não ganha prévia)
  void origin;
  return `Pronto, você entrou no Revela ✅\n\nPode voltar para a tela do app: ela já abriu sozinha.\n\nNão foi você? Responda SAIR.`;
}

export type StartDeps = {
  enabled: () => Promise<boolean>;
  /** grava o pedido; false = muitas tentativas (rede ou número) */
  save: (i: { id: string; secretHash: string; phone: string; marketing: boolean }) => Promise<"ok" | "limite">;
  createOptin: (i: { subjectId: string; replyText: string; messageTemplate: string }) => Promise<{ waLink: string; expiresAt?: string }>;
  newId: () => string;
  siteOrigin: string;
};
export type Result = { status: number; body: Record<string, unknown> };

export async function handleLoginStart(input: { phone?: unknown; marketing?: unknown }, d: StartDeps): Promise<Result> {
  const phone = normalizeBrPhone(input.phone);
  if (!phone) return { status: 400, body: { error: "telefone_invalido" } };
  let on = false;
  try { on = await d.enabled(); } catch { on = false; }
  if (!on) return { status: 503, body: { error: "indisponivel" } };
  const id = d.newId();
  if (!UUID_RE.test(id)) throw new Error("id");
  const secret = newReturnToken();
  if ((await d.save({ id, secretHash: await sha256Hex(secret), phone, marketing: input.marketing === true })) === "limite") {
    return { status: 429, body: { error: "muitas_tentativas" } };
  }
  try {
    const r = await d.createOptin({ subjectId: loginSubjectId(id), replyText: loginReplyText(d.siteOrigin), messageTemplate: LOGIN_TEMPLATE });
    return { status: 200, body: { requestId: id, secret, waLink: r.waLink, ...(r.expiresAt ? { expiresAt: r.expiresAt } : {}) } };
  } catch (e) {
    if (e instanceof WaGatewayError) return { status: 502, body: { error: "gateway_indisponivel" } };
    throw e;
  }
}

export type ClaimStatus = "pendente" | "expirado" | "outro_numero" | "invalido" | "ok";
export type PollDeps = {
  claim: (id: string, secretHash: string) => Promise<{ status: ClaimStatus; phone?: string }>;
  /** conta já ligada a este número (avisos confirmados por WhatsApp ou telefone da conta); null = conta nova */
  findUser: (phone: string) => Promise<string | null>;
  createUser: (phone: string) => Promise<string>;
  /** e-mail da conta (o real, se houver; senão grava o técnico) para emitir o link mágico */
  emailFor: (userId: string) => Promise<string>;
  magicLink: (email: string) => Promise<string>;
  finish: (id: string, userId: string) => Promise<void>;
};

export async function handleLoginPoll(input: { requestId?: unknown; secret?: unknown }, d: PollDeps): Promise<Result> {
  const id = typeof input.requestId === "string" ? input.requestId.toLowerCase() : "";
  const secret = typeof input.secret === "string" ? input.secret : "";
  if (!UUID_RE.test(id) || !SECRET_RE.test(secret)) return { status: 200, body: { status: "invalido" } };
  const c = await d.claim(id, await sha256Hex(secret));
  if (c.status !== "ok") return { status: 200, body: { status: c.status } };
  if (!c.phone) return { status: 200, body: { status: "invalido" } };
  const userId = (await d.findUser(c.phone)) ?? (await d.createUser(c.phone));
  const tokenHash = await d.magicLink(await d.emailFor(userId));
  await d.finish(id, userId);
  return { status: 200, body: { status: "ok", tokenHash } };
}

/** E-mail técnico de conta criada pelo telefone: mesmo domínio .invalid do link de volta (nunca recebe nada, nunca aparece na tela). */
export const phoneTechnicalEmail = (uuid: string) => `tel-${uuid}@retorno.invalid`;
