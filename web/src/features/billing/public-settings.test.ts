import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPublicSettings, parsePublicSettings } from "./public-settings";

afterEach(() => vi.unstubAllEnvs());
const cloud = () => {
  vi.stubEnv("NEXT_PUBLIC_MM_BACKEND", "supabase");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefgh.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "pk_publica");
};

describe("configurações públicas sem o SDK", () => {
  it("chama a RPC get_public_settings pela API REST com a chave pública e converte a resposta", async () => {
    cloud();
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ support_email: "oi@revela.test", company_legal_name: "Revela Ltda", company_cnpj: "00.000.000/0001-00", payments_env: "production", capacity_grace_pct: 10 }), { status: 200 }));
    const s = await fetchPublicSettings(fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledWith("https://abcdefgh.supabase.co/rest/v1/rpc/get_public_settings", expect.objectContaining({ method: "POST", body: "{}", headers: expect.objectContaining({ apikey: "pk_publica" }) }));
    expect(s).toEqual({ supportEmail: "oi@revela.test", supportPhone: null, companyLegalName: "Revela Ltda", companyCnpj: "00.000.000/0001-00", paymentsEnv: "production", capacityGracePct: 10 });
  });

  it("erro HTTP vira exceção (o rodapé cai no contato padrão)", async () => {
    cloud();
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 500 }));
    await expect(fetchPublicSettings(fetchImpl as unknown as typeof fetch)).rejects.toThrow("500");
  });

  it("fora da nuvem não chama a rede", async () => {
    vi.stubEnv("NEXT_PUBLIC_MM_BACKEND", "local");
    const fetchImpl = vi.fn();
    await expect(fetchPublicSettings(fetchImpl as unknown as typeof fetch)).resolves.toMatchObject({ supportEmail: null, paymentsEnv: "desligado" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("resposta nula ou com tipos errados vira nulos e ambiente desligado", () => {
    expect(parsePublicSettings(null)).toEqual({ supportEmail: null, supportPhone: null, companyLegalName: null, companyCnpj: null, paymentsEnv: "desligado", capacityGracePct: 0 });
    expect(parsePublicSettings({ support_email: 3, payments_env: "x", capacity_grace_pct: "15" })).toMatchObject({ supportEmail: null, paymentsEnv: "desligado", capacityGracePct: 15 });
  });
});
