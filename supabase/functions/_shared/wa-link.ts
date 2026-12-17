// Link que entra já logado nas mensagens ao anfitrião (puro, sem Deno). Aprovado pelo operador em 16/12/2026.
// A chave nasce na hora do envio (uso único, 24 h, só para quem confirmou o número; o banco decide em host_link_mint).
// Na mensagem vai /entrar/link/<chave>; no banco só o hash. Se a chave não sair, a mensagem vai com o link comum.
import { buildHostMessage, hostLinkVariant, hostTarget, type HostItem } from "./wa-host.ts";
import { sha256Hex } from "./wa-optin.ts";

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

/** 32 bytes aleatórios em base64url (43 caracteres). */
export function newLinkToken(): string {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export type MintFn = (outboxId: number, tokenHash: string, path: string) => Promise<boolean>;

/** Monta o texto do anfitrião com o link logado quando der; qualquer falha na chave cai no link comum (o aviso sai igual). */
export async function buildHostMessageLogged(i: HostItem, origin: string, mint: MintFn, token = newLinkToken()): Promise<string | null> {
  const path = hostTarget(i);
  if (path === null) return null;
  let link: string | undefined;
  try {
    if (await mint(i.id, await sha256Hex(token), path)) link = `${origin}/entrar/link/${token}${hostLinkVariant(i.kind) ? `?v=${hostLinkVariant(i.kind)}` : ""}`;
  } catch { /* sem link logado */ }
  return buildHostMessage(i, origin, link);
}

export type ConsumeStatus = "ok" | "expirado" | "usado" | "invalido";
export type ConsumeDeps = {
  consume: (tokenHash: string) => Promise<{ status: ConsumeStatus; userId?: string; path?: string }>;
  emailFor: (userId: string) => Promise<string>;
  magicLink: (email: string) => Promise<string>;
};

/** Página /entrar/link/<chave>: {status, path?, tokenHash?}. Só "ok" traz tokenHash; vencido/usado traz o caminho para entrar de novo. */
export async function handleLinkConsume(input: { token?: unknown }, d: ConsumeDeps): Promise<{ status: number; body: Record<string, unknown> }> {
  if (typeof input.token !== "string" || !TOKEN_RE.test(input.token)) return { status: 200, body: { status: "invalido" } };
  const r = await d.consume(await sha256Hex(input.token));
  const path = typeof r.path === "string" && r.path.startsWith("/") && !r.path.startsWith("//") ? r.path : undefined;
  if (r.status !== "ok" || !r.userId) return { status: 200, body: { status: r.status === "ok" ? "invalido" : r.status, ...(path ? { path } : {}) } };
  const tokenHash = await d.magicLink(await d.emailFor(r.userId));
  return { status: 200, body: { status: "ok", tokenHash, ...(path ? { path } : {}) } };
}
