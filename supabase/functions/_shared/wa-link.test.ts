import { describe, expect, it, vi } from "vitest";
import { buildHostMessageLogged, handleLinkConsume, newLinkToken } from "./wa-link.ts";
import { buildHostMessage, type HostItem } from "./wa-host.ts";
import { sha256Hex } from "./wa-optin.ts";

const EV = "11111111-1111-4111-8111-111111111111";
const item = (kind: string): HostItem => ({ id: 42, kind, phone: "5565911112222", host_name: "Ana Souza", event_id: EV, event_title: "Festa", event_code: "ABC", plan_code: "ate150", attempts: 0 });
const ORIGIN = "https://revela.test";

describe("newLinkToken", () => {
  it("43 caracteres base64url, diferentes a cada vez", () => {
    const a = newLinkToken(), b = newLinkToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
  });
});

describe("buildHostMessageLogged", () => {
  it("com chave: o link da mensagem é /entrar/link/<chave> e o banco recebe só o hash e o caminho da tela", async () => {
    const mint = vi.fn(async () => true);
    const token = newLinkToken();
    const text = await buildHostMessageLogged(item("ativ_limite"), ORIGIN, mint, token);
    expect(text).toContain(`${ORIGIN}/entrar/link/${token}?v=plano\n`);
    expect(text).not.toContain("/painel/");
    expect(mint).toHaveBeenCalledWith(42, await sha256Hex(token), `/painel/${EV}/plano?utm_source=whatsapp&utm_medium=ativacao&utm_campaign=ativ_limite`);
  });
  it("a prévia do link segue o que a mensagem abre (?v=)", async () => {
    const t = "A".repeat(43);
    expect(await buildHostMessageLogged(item("ativ_criado"), ORIGIN, async () => true, t)).toContain(`/entrar/link/${t}?v=qr`);
    expect(await buildHostMessageLogged(item("pedido_24h"), ORIGIN, async () => true, t)).toContain(`/entrar/link/${t}?v=pagamento`);
  });
  it("chave recusada ou erro: mesmo texto com o link comum", async () => {
    const comum = buildHostMessage(item("pedido_1h"), ORIGIN);
    expect(await buildHostMessageLogged(item("pedido_1h"), ORIGIN, async () => false)).toBe(comum);
    expect(await buildHostMessageLogged(item("pedido_1h"), ORIGIN, async () => { throw new Error("x"); })).toBe(comum);
    expect(comum).toContain(`${ORIGIN}/painel/${EV}/plano?plano=ate150`);
  });
  it("tipo sem texto: não cria chave", async () => {
    const mint = vi.fn(async () => true);
    expect(await buildHostMessageLogged(item("desconhecido"), ORIGIN, mint)).toBeNull();
    expect(mint).not.toHaveBeenCalled();
  });
});

describe("handleLinkConsume", () => {
  const deps = (r: { status: "ok" | "expirado" | "usado" | "invalido"; userId?: string; path?: string }) => ({
    consume: vi.fn(async () => r), emailFor: vi.fn(async () => "a@b.c"), magicLink: vi.fn(async () => "hash123"),
  });
  it("chave boa: entra (tokenHash) e segue para a tela", async () => {
    const d = deps({ status: "ok", userId: "u1", path: "/painel/x/qr" });
    const token = newLinkToken();
    expect((await handleLinkConsume({ token }, d)).body).toEqual({ status: "ok", tokenHash: "hash123", path: "/painel/x/qr" });
    expect(d.consume).toHaveBeenCalledWith(await sha256Hex(token));
    expect(d.emailFor).toHaveBeenCalledWith("u1");
  });
  it("vencida ou usada: sem login, com o caminho para entrar de novo", async () => {
    expect((await handleLinkConsume({ token: newLinkToken() }, deps({ status: "expirado", path: "/eventos" }))).body).toEqual({ status: "expirado", path: "/eventos" });
    const d = deps({ status: "usado", path: "/eventos" });
    expect((await handleLinkConsume({ token: newLinkToken() }, d)).body).toEqual({ status: "usado", path: "/eventos" });
    expect(d.magicLink).not.toHaveBeenCalled();
  });
  it("formato errado nem chega ao banco; caminho estranho é descartado", async () => {
    const d = deps({ status: "ok", userId: "u1" });
    expect((await handleLinkConsume({ token: "abc" }, d)).body).toEqual({ status: "invalido" });
    expect(d.consume).not.toHaveBeenCalled();
    const e = deps({ status: "expirado", path: "//mal.com" });
    expect((await handleLinkConsume({ token: newLinkToken() }, e)).body).toEqual({ status: "expirado" });
  });
});
