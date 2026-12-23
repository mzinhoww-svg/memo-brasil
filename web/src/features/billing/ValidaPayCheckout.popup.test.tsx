import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const api = vi.hoisted(() => ({ config: vi.fn(), recover: vi.fn(), call: vi.fn(), quote: vi.fn(), open: vi.fn(), mark: vi.fn() }));
vi.mock("./validapay-client", async (importOriginal) => ({ ...await importOriginal<typeof import("./validapay-client")>(), sandboxConfig: api.config, recoverSandbox: api.recover, sandboxCall: api.call }));
vi.mock("./api", () => ({ formatBRL: (n: number) => `R$ ${(n / 100).toFixed(2).replace(".", ",")}`, quote: api.quote, listPosePacks: async () => [], listPublicPlans: async () => [] }));
vi.mock("./upsell", () => ({ openUpsell: api.open, markUpsell: api.mark }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ browserSupabase: () => ({ auth: { getUser: async () => ({ data: { user: { email: "test@example.test" } } }) } }) }));
import { ValidaPayCheckout, type ValidaPayCheckoutProps } from "./ValidaPayCheckout";

const OFERTA = {
  kind: "antes_de_pagar", laterCents: 2000, gift: true, expiresAt: "2026-12-26T13:00:00Z",
  from: { code: "ate50", amountCents: 990, maxGuests: 50, maxShots: 36 }, to: { code: "ate150", amountCents: 1990, listCents: 2990, maxGuests: 150, maxShots: 36 },
};
let evento = "", n = 0;
const onSwitchPlan = vi.fn();
const tela = (props: Partial<ValidaPayCheckoutProps> = {}) => <ValidaPayCheckout eventId={evento} planCode="ate50" onSwitchPlan={onSwitchPlan} {...props} />;
const pagar = (valor: string) => screen.findByRole("button", { name: `Pagar R$ ${valor} com Pix` });
const passos = () => api.mark.mock.calls.map(([, , passo]) => passo);
/** Tempo para qualquer consulta que ainda fosse sair. */
const assentar = () => new Promise((r) => setTimeout(r, 30));

beforeEach(() => {
  vi.clearAllMocks(); sessionStorage.clear();
  evento = `evento-${++n}`;
  api.config.mockResolvedValue({ enabled: true, environment: "sandbox", publicId: null, requires3DS: true });
  api.recover.mockResolvedValue(null);
  api.quote.mockImplementation(async (_e, plano) => ({ payable: true, amountCents: plano === "ate50" ? 990 : 1990 }));
  api.open.mockResolvedValue(OFERTA);
});

describe("popup antes de pagar", () => {
  it("aparece sobre o resumo já pronto", async () => {
    render(tela());
    expect(await screen.findByRole("dialog", { name: /cabem 150 convidados/ })).toBeInTheDocument();
    expect(await pagar("9,90")).toBeInTheDocument();
    expect(api.open.mock.calls).toEqual([[evento, "antes_de_pagar"]]);
  });

  it("aceitar trava o popup até o plano mudar, e o pagamento novo começa do zero, com a cotação e a chave dele", async () => {
    // uma tentativa anterior do plano de 50 que não chegou ao banco deixou a chave dela guardada
    const antiga = "11111111-1111-4111-8111-111111111111";
    sessionStorage.setItem(`validapay:sandbox:${evento}:ate50:pix`, antiga);
    const { rerender } = render(tela());
    fireEvent.click(await screen.findByRole("button", { name: /Quero 150 por R\$\s19,90/ }));
    expect(onSwitchPlan.mock.calls).toEqual([["ate150"]]);
    expect(screen.getByRole("button", { name: "Abrindo pagamento…" })).toBeDisabled();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    rerender(tela({ planCode: "ate150" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText(/9,90/)).not.toBeInTheDocument(); // nem por um instante o preço de um com o nome do outro
    fireEvent.click(await pagar("19,90").then((b) => { fireEvent.change(screen.getByLabelText("CPF ou CNPJ"), { target: { value: "12345678901" } }); return b; }));
    await waitFor(() => expect(api.call).toHaveBeenCalled());
    expect(api.call.mock.calls[0][0]).toMatchObject({ action: "reserve", planCode: "ate150" });
    expect(api.call.mock.calls[0][0].idempotencyKey).not.toBe(antiga);
    expect(passos()).toEqual(["visto", "aceitou"]);
    expect(api.open).toHaveBeenCalledTimes(1);

    rerender(tela()); // voltar do navegador
    expect(await pagar("9,90")).toBeEnabled();
    await assentar();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.open).toHaveBeenCalledTimes(1);
  });

  it("ficar com 50 deixa o pagamento como estava, sem cotar de novo", async () => {
    render(tela());
    fireEvent.click(await screen.findByRole("button", { name: /Fico com 50/ }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await pagar("9,90")).toBeEnabled();
    expect(api.quote).toHaveBeenCalledTimes(1);
    expect(onSwitchPlan).not.toHaveBeenCalled();
    expect(passos()).toEqual(["visto", "ficou"]);
  });

  it("sem resposta do banco, o pagamento segue igual", async () => {
    api.open.mockResolvedValue(null);
    render(tela());
    expect(await pagar("9,90")).toBeEnabled();
    await assentar();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.mark).not.toHaveBeenCalled();
  });

  const pedido = (extra: object) => () => api.recover.mockResolvedValue({ orderId: "order", environment: "sandbox", planCode: "ate50", amountCents: 990, paymentMethod: "pix", canAbandon: false, ...extra });
  it.each<[string, () => unknown, Partial<ValidaPayCheckoutProps>, RegExp]>([
    ["outro plano", () => undefined, { planCode: "ate150" }, /Pagar R\$ 19,90/],
    ["quem não sabe trocar de plano", () => undefined, { onSwitchPlan: undefined }, /Pagar R\$ 9,90/],
    ["cotação que falhou", () => api.quote.mockRejectedValue(new Error("offline")), {}, /Tentar novamente/],
    ["plano que não pode ser pago", () => api.quote.mockResolvedValue({ payable: false, reason: "ja_incluido", amountCents: 0 }), {}, /Tentar novamente/],
    ["checkout desligado", () => api.config.mockResolvedValue({ enabled: false, environment: "sandbox", publicId: null }), {}, /Tentar de novo/],
    ["pedido já pago", pedido({ status: "pago" }), {}, /Solicitar estorno/],
    ["pedido reservado", pedido({ status: "criado", canAbandon: true }), {}, /Pagar R\$ 9,90/],
    ["pedido antigo de outro plano, já vencido", pedido({ status: "expirado", planCode: "festa" }), {}, /Pagar R\$ 9,90/],
  ])("nem pergunta: %s", async (_nome, preparar, props, botao) => {
    preparar();
    render(tela(props));
    expect(await screen.findByRole("button", { name: botao })).toBeInTheDocument();
    await assentar();
    expect(api.open).not.toHaveBeenCalled();
  });

  it("nem pergunta quando a pessoa volta ao resumo depois de um pedido vencido", async () => {
    pedido({ status: "expirado" })();
    render(tela());
    fireEvent.click(await screen.findByRole("button", { name: "Tentar novo pagamento" }));
    expect(await pagar("9,90")).toBeInTheDocument();
    await assentar();
    expect(api.open).not.toHaveBeenCalled();
  });
});
