import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
const verifyOtp = vi.fn();
vi.mock("@/lib/supabase/client", () => ({ browserSupabase: () => ({ functions: { invoke }, auth: { verifyOtp } }) }));

const { consumeLoginLink } = await import("./login-whatsapp");
beforeEach(() => { invoke.mockReset(); verifyOtp.mockReset(); });

describe("consumeLoginLink (link logado das mensagens)", () => {
  it("chave boa: abre a sessão e segue para a tela", async () => {
    invoke.mockResolvedValueOnce({ data: { status: "ok", tokenHash: "h1", path: "/painel/x/qr" }, error: null });
    verifyOtp.mockResolvedValueOnce({ error: null });
    expect(await consumeLoginLink("t".repeat(43))).toEqual({ status: "ok", path: "/painel/x/qr" });
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: "h1", type: "magiclink" });
  });
  it("vencida: pede para entrar de novo, com a mesma tela depois", async () => {
    invoke.mockResolvedValueOnce({ data: { status: "expirado", path: "/painel/x/plano" }, error: null });
    expect(await consumeLoginLink("t".repeat(43))).toEqual({ status: "entrar", path: "/painel/x/plano" });
  });
  it("caminho de fora ou erro de rede: vai para /eventos", async () => {
    invoke.mockResolvedValueOnce({ data: { status: "usado", path: "//mal.com" }, error: null });
    expect(await consumeLoginLink("x")).toEqual({ status: "entrar", path: "/eventos" });
    invoke.mockRejectedValueOnce(new Error("rede"));
    expect(await consumeLoginLink("x")).toEqual({ status: "entrar", path: "/eventos" });
  });
});
