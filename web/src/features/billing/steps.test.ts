import { beforeEach, describe, expect, it, vi } from "vitest";
const sb = vi.hoisted(() => ({ rpc: vi.fn(), mode: "supabase" }));
vi.mock("@/lib/supabase/client", () => ({ browserSupabase: () => ({ rpc: sb.rpc }) }));
vi.mock("@/lib/supabase/env", () => ({ backendMode: () => sb.mode }));
import { markStep } from "./steps";

beforeEach(() => { vi.clearAllMocks(); sb.mode = "supabase"; });

describe("markStep", () => {
  it("avisa o banco do passo, sem devolver nada para esperar", () => {
    sb.rpc.mockResolvedValue({ error: null });
    expect(markStep("evento", "plano_visto")).toBeUndefined();
    expect(sb.rpc).toHaveBeenCalledWith("event_step_mark", { p_event: "evento", p_step: "plano_visto" });
  });
  it("fora da nuvem não chama nada", () => {
    sb.mode = "local";
    markStep("evento", "plano_visto");
    expect(sb.rpc).not.toHaveBeenCalled();
  });
  it("rede fora ou erro na hora não aparecem para a pessoa", async () => {
    sb.rpc.mockReturnValueOnce(Promise.reject(new Error("rede")));
    expect(() => markStep("evento", "convite_enviado")).not.toThrow();
    sb.rpc.mockImplementationOnce(() => { throw new Error("cliente"); });
    expect(() => markStep("evento", "convite_enviado")).not.toThrow();
    await Promise.resolve();
  });
});
