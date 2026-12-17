import { describe, expect, it, vi } from "vitest";
import { WaGatewayError } from "./wa-gateway";
import { handleLoginPoll, handleLoginStart, LOGIN_TEMPLATE, loginReplyText, loginSubjectId, normalizeBrPhone, parseLoginSubject, phoneTechnicalEmail, type PollDeps, type StartDeps } from "./wa-login";
import { sha256Hex } from "./wa-optin";

const ID = "33333333-3333-4333-8333-333333333333";
const USER = "44444444-4444-4444-8444-444444444444";
const start = (over: Partial<StartDeps> = {}): StartDeps => ({
  enabled: vi.fn(async () => true),
  save: vi.fn(async () => "ok" as const),
  createOptin: vi.fn(async () => ({ waLink: "https://wa.me/5565000000000?text=x", expiresAt: "2026-12-17T00:15:00Z" })),
  newId: () => ID,
  siteOrigin: "https://app.example.test",
  ...over,
});
const poll = (over: Partial<PollDeps> = {}): PollDeps => ({
  claim: vi.fn(async () => ({ status: "ok" as const, phone: "5565999991111" })),
  findUser: vi.fn(async () => USER),
  createUser: vi.fn(async () => "55555555-5555-4555-8555-555555555555"),
  emailFor: vi.fn(async () => "ana@example.test"),
  magicLink: vi.fn(async () => "hash-123"),
  finish: vi.fn(async () => undefined),
  ...over,
});
const SECRET = "a".repeat(43);

describe("telefone e subject", () => {
  it("normaliza número brasileiro com máscara, +55 ou zero", () => {
    expect(normalizeBrPhone("(65) 99999-1111")).toBe("5565999991111");
    expect(normalizeBrPhone("+55 65 99999 1111")).toBe("5565999991111");
    expect(normalizeBrPhone("065999991111")).toBe("5565999991111");
    expect(normalizeBrPhone("123")).toBeNull();
    expect(normalizeBrPhone(undefined)).toBeNull();
  });
  it("subject login.<id> vai e volta; outros formatos não", () => {
    expect(parseLoginSubject(loginSubjectId(ID))).toEqual({ requestId: ID });
    expect(parseLoginSubject(`host.${ID}`)).toBeNull();
    expect(parseLoginSubject("login.x")).toBeNull();
  });
  it("mensagem da pessoa diz o que ela quer e leva o código; resposta tem a saída", () => {
    expect(LOGIN_TEMPLATE).toContain("{{code}}");
    expect(LOGIN_TEMPLATE).toContain("Revela");
    expect(LOGIN_TEMPLATE.length).toBeLessThanOrEqual(300);
    const r = loginReplyText("https://app.example.test");
    expect(r).toContain("SAIR");
    expect(r).not.toMatch(/memo/i);
    expect(r.length).toBeLessThanOrEqual(1000);
  });
  it("e-mail técnico usa o domínio que a tela já esconde", () => {
    expect(phoneTechnicalEmail(ID)).toMatch(/@retorno\.invalid$/);
  });
});

describe("handleLoginStart", () => {
  it("devolve o link e o segredo; o banco só recebe o hash", async () => {
    const d = start();
    const r = await handleLoginStart({ phone: "(65) 99999-1111", marketing: true }, d);
    expect(r.status).toBe(200);
    expect(r.body.requestId).toBe(ID);
    expect(String(r.body.waLink)).toMatch(/^https:\/\/wa\.me\//);
    const secret = String(r.body.secret);
    expect(secret).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(d.save).toHaveBeenCalledWith({ id: ID, secretHash: await sha256Hex(secret), phone: "5565999991111", marketing: true });
    expect(d.createOptin).toHaveBeenCalledWith(expect.objectContaining({ subjectId: `login.${ID}`, messageTemplate: LOGIN_TEMPLATE }));
  });
  it("número inválido não chega ao banco", async () => {
    const d = start();
    expect((await handleLoginStart({ phone: "12" }, d)).status).toBe(400);
    expect(d.save).not.toHaveBeenCalled();
  });
  it("recurso desligado responde indisponível", async () => {
    const r = await handleLoginStart({ phone: "65999991111" }, start({ enabled: async () => false }));
    expect(r).toEqual({ status: 503, body: { error: "indisponivel" } });
  });
  it("limite de tentativas vira 429", async () => {
    const r = await handleLoginStart({ phone: "65999991111" }, start({ save: async () => "limite" }));
    expect(r.status).toBe(429);
  });
  it("marketing só com true explícito", async () => {
    const d = start();
    await handleLoginStart({ phone: "65999991111", marketing: "sim" }, d);
    expect(d.save).toHaveBeenCalledWith(expect.objectContaining({ marketing: false }));
  });
  it("gateway fora do ar vira 502", async () => {
    const r = await handleLoginStart({ phone: "65999991111" }, start({ createOptin: async () => { throw new WaGatewayError("unavailable", 500); } }));
    expect(r.status).toBe(502);
  });
});

describe("handleLoginPoll", () => {
  it("pendente só repassa o estado", async () => {
    const d = poll({ claim: async () => ({ status: "pendente" }) });
    expect((await handleLoginPoll({ requestId: ID, secret: SECRET }, d)).body).toEqual({ status: "pendente" });
    expect(d.magicLink).not.toHaveBeenCalled();
  });
  it("confirmado: conta existente recebe a sessão e o pedido é ligado a ela", async () => {
    const d = poll();
    const r = await handleLoginPoll({ requestId: ID, secret: SECRET }, d);
    expect(r.body).toEqual({ status: "ok", tokenHash: "hash-123" });
    expect(d.createUser).not.toHaveBeenCalled();
    expect(d.finish).toHaveBeenCalledWith(ID, USER);
  });
  it("número sem conta cria a conta", async () => {
    const d = poll({ findUser: async () => null });
    await handleLoginPoll({ requestId: ID, secret: SECRET }, d);
    expect(d.createUser).toHaveBeenCalledWith("5565999991111");
    expect(d.finish).toHaveBeenCalledWith(ID, "55555555-5555-4555-8555-555555555555");
  });
  it("segredo ou id malformado nem consulta o banco", async () => {
    const d = poll();
    expect((await handleLoginPoll({ requestId: ID, secret: "curto" }, d)).body).toEqual({ status: "invalido" });
    expect((await handleLoginPoll({ requestId: "x", secret: SECRET }, d)).body).toEqual({ status: "invalido" });
    expect(d.claim).not.toHaveBeenCalled();
  });
  it("mensagem de outro número não abre sessão", async () => {
    const d = poll({ claim: async () => ({ status: "outro_numero" }) });
    expect((await handleLoginPoll({ requestId: ID, secret: SECRET }, d)).body).toEqual({ status: "outro_numero" });
    expect(d.findUser).not.toHaveBeenCalled();
  });
});
