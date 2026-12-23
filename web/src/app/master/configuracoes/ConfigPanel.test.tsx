import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ rpc: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ browserSupabase: () => ({ rpc: m.rpc }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: m.refresh }) }));
import { ConfigPanel } from "./ConfigPanel";
import { viewOf, type ConfigOverview } from "./config";

const antiga: ConfigOverview = {
  paymentsEnv: "production", flags: { validapay_checkout: true, validapay_card: false, printed_album: false }, webhook: null,
  settings: { pixMinutes: 15, supportEmail: null, supportPhone: null, companyLegalName: null, companyCnpj: null, capacityGracePct: 10 },
};
const abrir = (o: ConfigOverview) => render(<ConfigPanel overview={o} view={viewOf(o, "u", () => "")} />);
const chave = () => screen.getByRole("switch", { name: "Popup de oferta" });
beforeEach(() => { vi.clearAllMocks(); m.rpc.mockResolvedValue({ error: null }); });

describe("chave do popup de oferta", () => {
  it("resposta antiga do servidor: sem a chave e sem a linha de números", () => {
    abrir(antiga);
    expect(screen.queryByRole("switch", { name: "Popup de oferta" })).not.toBeInTheDocument();
    expect(screen.queryByText(/apareceu/i)).not.toBeInTheDocument();
  });
  it.each([[false, "Ligar popup"], [true, "Desligar popup"]])("ligada = %s: mostra os números e troca pela RPC, com motivo", async (ligada, botao) => {
    abrir({ ...antiga, flags: { ...antiga.flags, popup_oferta: ligada }, popup: { shown: 12, accepted: 4, paidUp: 3, paidAny: 6 } });
    expect(chave()).toHaveAttribute("aria-checked", String(ligada));
    expect(screen.getByText("Apareceu 12 vezes em 30 dias. 4 quiseram 150. 3 pagaram 150, 6 pagaram algum plano.")).toBeInTheDocument();
    fireEvent.click(chave());
    fireEvent.change(screen.getByLabelText("Motivo"), { target: { value: "Começar a medir" } });
    fireEvent.click(screen.getByRole("button", { name: botao }));
    await waitFor(() => expect(m.refresh).toHaveBeenCalled());
    expect(m.rpc).toHaveBeenCalledWith("admin_set_feature_flag", { p_key: "popup_oferta", p_enabled: !ligada, p_rollout: {}, p_reason: "Começar a medir" });
  });
});
