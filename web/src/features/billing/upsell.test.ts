import { beforeEach, describe, expect, it, vi } from "vitest";
const sb = vi.hoisted(() => ({ rpc: vi.fn(), mode: "supabase" }));
vi.mock("@/lib/supabase/client", () => ({ browserSupabase: () => ({ rpc: sb.rpc }) }));
vi.mock("@/lib/supabase/env", () => ({ backendMode: () => sb.mode }));
import { markUpsell, openUpsell } from "./upsell";

const DE = { code: "ate50", amountCents: 990, maxGuests: 50, maxShots: 36 };
const PARA = { code: "ate150", amountCents: 2990, maxGuests: 150, maxShots: 36 };
const cheia = { kind: "antes_de_pagar", from: DE, to: PARA, laterCents: 2000 };
const presente = { ...cheia, to: { ...PARA, amountCents: 1990, listCents: 2990 }, gift: true, expiresAt: "2026-12-26T13:00:00+00:00" };
const limite = { ...presente, kind: "limite", gift: false, current: { maxGuests: 10, maxShots: 10 } };
const responde = (data: unknown, error: unknown = null) => sb.rpc.mockResolvedValue({ data, error });

beforeEach(() => { vi.clearAllMocks(); sb.mode = "supabase"; });

describe("openUpsell", () => {
  it.each([["sem desconto", cheia], ["com presente", presente], ["poses sem limite", { ...cheia, to: { ...PARA, maxShots: null } }]])("aceita a resposta %s, sem inventar campo", async (_nome, data) => {
    responde(data);
    expect(await openUpsell("evento", "antes_de_pagar")).toEqual(data);
    expect(sb.rpc).toHaveBeenCalledWith("upsell_open", { p_event: "evento", p_kind: "antes_de_pagar" });
  });
  it("no painel, traz o plano grátis que encheu", async () => {
    responde(limite);
    expect(await openUpsell("evento", "limite")).toEqual(limite);
  });

  it.each<[string, unknown]>([
    ["o banco disse não", null],
    ["texto", "ok"],
    ["lista", [cheia]],
    ["outro tipo de popup", limite],
    ["plano sem limite de convidados", { ...cheia, to: { ...PARA, maxGuests: null } }],
    ["poses ausentes", { ...cheia, from: { code: "ate50", amountCents: 990, maxGuests: 50 } }],
    ["preço em texto", { ...cheia, to: { ...PARA, amountCents: "2990" } }],
    ["nada a mais para pagar", { ...cheia, to: { ...PARA, amountCents: 990 } }],
    ["sem laterCents", { ...cheia, laterCents: undefined }],
    ["preço cheio nulo", { ...presente, to: { ...PARA, listCents: null } }],
    ["prazo ilegível", { ...presente, expiresAt: "amanhã" }],
    ["presente em texto", { ...presente, gift: "sim" }],
  ])("resposta estranha não mostra nada: %s", async (_nome, data) => {
    responde(data);
    expect(await openUpsell("evento", "antes_de_pagar")).toBeNull();
  });
  it("painel sem o plano atual não mostra nada", async () => {
    responde({ ...limite, current: undefined });
    expect(await openUpsell("evento", "limite")).toBeNull();
  });
  it("erro do banco (função que ainda não existe, sem acesso) e falha de rede não mostram nada", async () => {
    responde(null, { code: "PGRST202" });
    expect(await openUpsell("evento", "antes_de_pagar")).toBeNull();
    sb.rpc.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await openUpsell("evento", "antes_de_pagar")).toBeNull();
  });
  it("modo local nem pergunta", async () => {
    sb.mode = "local";
    expect(await openUpsell("evento", "antes_de_pagar")).toBeNull();
    markUpsell("evento", "antes_de_pagar", "visto");
    expect(sb.rpc).not.toHaveBeenCalled();
  });
});

describe("markUpsell", () => {
  it("manda o passo e engole qualquer falha", async () => {
    sb.rpc.mockRejectedValueOnce(new Error("offline"));
    expect(markUpsell("evento", "limite", "ficou")).toBeUndefined();
    expect(sb.rpc).toHaveBeenCalledWith("upsell_mark", { p_event: "evento", p_kind: "limite", p_step: "ficou" });
    sb.rpc.mockImplementationOnce(() => { throw new Error("sem configuração"); });
    expect(() => markUpsell("evento", "limite", "visto")).not.toThrow();
  });
});
