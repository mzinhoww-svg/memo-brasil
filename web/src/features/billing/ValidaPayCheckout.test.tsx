import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const api = vi.hoisted(() => ({ config: vi.fn(), recover: vi.fn(), call: vi.fn(), quote: vi.fn(), refund: vi.fn(), card: vi.fn(), invoke: vi.fn() }));
vi.mock("./validapay-client", async (importOriginal) => ({ ...await importOriginal<typeof import("./validapay-client")>(), sandboxConfig: api.config, recoverSandbox: api.recover, sandboxCall: api.call, sandboxRefund: api.refund }));
vi.mock("./validapay-card", () => ({ prepareCard: api.card }));
vi.mock("./api", () => ({ formatBRL: (n: number) => `R$ ${n / 100}`, quote: api.quote, listPosePacks: async () => [], listPublicPlans: async () => [{ code: "festa", name: "Festa", isFree: false, maxGuests: 30, maxShots: 24, priceCents: 2900, features: [] }] }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ browserSupabase: () => ({ functions: { invoke: api.invoke }, auth: { getUser: async () => ({ data: { user: { email: "test@example.test" } } }) } }) }));
import { ValidaPayCheckout } from "./ValidaPayCheckout";
beforeEach(() => {
  vi.clearAllMocks(); api.config.mockResolvedValue({ enabled: true, environment: "sandbox", publicId: null, requires3DS: true }); api.recover.mockResolvedValue(null);
  api.quote.mockResolvedValue({ payable: true, amountCents: 2900 });
});
describe("sandbox native checkout", () => {
  it("fails closed when the backend feature is disabled", async () => {
    api.config.mockResolvedValue({ enabled: false, environment: "sandbox", publicId: null });
    render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    expect(await screen.findByText(/Checkout indisponível/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Gerar Pix/ })).not.toBeInTheDocument();
  });
  it("does not offer card without the sandbox publicId", async () => {
    render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    expect(await screen.findByRole("radio", { name: "Pix" })).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "Cartão de crédito" })).not.toBeInTheDocument();
  });
  it("com o cartão desligado, nem a frase dos dados do cartão aparece; ligado, a opção e a frase voltam", async () => {
    const { unmount } = render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    await screen.findByRole("radio", { name: "Pix" });
    expect(document.body.textContent).not.toMatch(/cart[ãa]o/i);
    unmount();
    api.config.mockResolvedValue({ enabled: true, environment: "sandbox", publicId: "public", requires3DS: true });
    render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    expect(await screen.findByRole("radio", { name: "Cartão de crédito" })).toBeInTheDocument();
    expect(screen.getByText(/Os dados do cartão não passam pelo Revela/)).toBeInTheDocument();
  });
  const comPresente = (expiresAt = "2099-12-26T14:00:00Z") => ({ payable: true, amountCents: 1990, discount: { pct: 33, listCents: 2990, expiresAt } });
  it("com desconto: preço cheio riscado, quanto sai, prazo no fuso do evento e o valor final no botão", async () => {
    api.quote.mockResolvedValue(comPresente());
    render(<ValidaPayCheckout eventId="event" planCode="festa" timezone="America/Cuiaba" />);
    expect(await screen.findByRole("button", { name: /^Pagar R\$ 19\.9 com Pix$/ })).toBeInTheDocument();
    expect(document.querySelector(".order-p s")).toHaveTextContent("em vez de R$ 29,90");
    expect(screen.getByTestId("desconto")).toHaveTextContent("Vale até sábado, 26/12, às 10h− R$ 10,00");
  });
  it.each<[string, object]>([
    ["sem desconto", { payable: true, amountCents: 2900 }],
    ["prazo vencido", comPresente("2020-01-01T00:00:00Z")],
    ["preço cheio igual ao cobrado", { payable: true, amountCents: 2990, discount: { pct: 0, listCents: 2990, expiresAt: "2099-12-26T14:00:00Z" } }],
  ])("%s: só o total, sem riscado", async (_nome, cotacao) => {
    api.quote.mockResolvedValue(cotacao);
    render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    await screen.findByRole("radio", { name: "Pix" });
    expect(document.querySelector(".order-p s")).toBeNull();
    expect(screen.queryByTestId("desconto")).toBeNull();
  });
  it("a reserva veio com outro valor: some o desconto da cotação antiga e pede para confirmar", async () => {
    api.quote.mockResolvedValue(comPresente());
    api.call.mockResolvedValue({ orderId: "order", environment: "sandbox", status: "criado", planCode: "festa", amountCents: 2990, canAbandon: true });
    render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    fireEvent.change(await screen.findByLabelText("CPF ou CNPJ"), { target: { value: "12345678901" } });
    fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ .* com Pix$/ }));
    expect(await screen.findByText(/O valor foi atualizado/)).toBeInTheDocument();
    expect(screen.queryByTestId("desconto")).toBeNull();
    expect(screen.getByRole("button", { name: /^Pagar R\$ 29\.9 com Pix$/ })).toBeInTheDocument();
    expect(api.call).toHaveBeenCalledTimes(1);
  });
  it("prevents duplicate Pix submission and displays copy-and-paste data in the app", async () => {
    let complete: (x: unknown) => void = () => undefined;
    api.call.mockImplementation((body) => body.action === "reserve" ? new Promise((resolve) => { complete = resolve; }) : Promise.resolve({ orderId: "order", environment: "sandbox", status: "pendente", planCode: "festa", amountCents: 2900, emv: "000201-test" }));
    render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    const submit = await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ });
    fireEvent.change(screen.getByLabelText("CPF ou CNPJ"), { target: { value: "12345678901" } });
    fireEvent.click(submit); fireEvent.click(submit);
    await waitFor(() => expect(api.call).toHaveBeenCalledTimes(1));
    const sent = api.call.mock.calls[0][0];
    expect(sent).toMatchObject({ action: "reserve", method: "pix" });
    expect(sent).not.toHaveProperty("amountCents");
    complete({ orderId: "order", environment: "sandbox", status: "criado", planCode: "festa", amountCents: 2900, canAbandon: true });
    expect(await screen.findByText("000201-test")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Mercado Pago/ })).not.toBeInTheDocument();
    expect(api.call.mock.calls[1][0]).toMatchObject({ action: "submit", customer: { name: "test", documentNumber: "12345678901" } });
  });
  it("restores paid orders from the backend without creating a charge", async () => {
    api.recover.mockResolvedValue({ orderId: "order", environment: "sandbox", status: "pago", amountCents: 2900, planCode: "festa" });
    render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    expect(await screen.findByRole("heading", { name: "Pago." })).toBeInTheDocument();
    expect(api.call).not.toHaveBeenCalled();
  });
  it("allows resuming an uncertain creation using the existing server order", async () => {
    api.recover.mockResolvedValue({ orderId: "order", environment: "sandbox", status: "criado", amountCents: 2900, planCode: "festa", paymentMethod: "pix", canAbandon: true });
    render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    expect(await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ })).toBeInTheDocument();
  });
  it("offers a fresh intention after server-confirmed expiry", async () => {
    api.recover.mockResolvedValue({ orderId: "order", environment: "sandbox", status: "expirado", amountCents: 2900, planCode: "festa" });
    render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    expect(await screen.findByRole("button", { name: "Tentar novo pagamento" })).toBeInTheDocument();
  });
  it("requests an explicit sandbox refund only after a second confirmation", async () => {
    api.recover.mockResolvedValue({ orderId: "order", environment: "sandbox", status: "pago", amountCents: 2900, planCode: "festa" });
    api.refund.mockResolvedValue({ confirmed: true, refundedCents: 2900 });
    render(<ValidaPayCheckout eventId="event" planCode="festa" />);
    fireEvent.click(await screen.findByRole("button", { name: "Solicitar estorno de teste" }));
    expect(api.refund).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar estorno integral" }));
    expect(await screen.findByText("Pagamento estornado")).toBeInTheDocument();
    expect(api.refund).toHaveBeenCalledTimes(1);
  });
});

it("hides test refund for production paid orders", async () => {
  api.config.mockResolvedValue({ enabled: true, environment: "production", publicId: "public", requires3DS: true });
  api.recover.mockResolvedValue({ orderId: "order", environment: "production", status: "pago", amountCents: 2900, planCode: "festa", canAbandon: false });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  expect(await screen.findByRole("heading", { name: "Pago." })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Solicitar estorno de teste" })).not.toBeInTheDocument();
});
it("abandons only server-approved untouched orders and requotes before changing method", async () => {
  api.config.mockResolvedValue({ enabled: true, environment: "production", publicId: "public", requires3DS: true });
  api.recover.mockResolvedValue({ orderId: "order", environment: "production", status: "criado", amountCents: 2900, planCode: "festa", paymentMethod: "pix", canAbandon: true });
  api.call.mockResolvedValue({ abandoned: true });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  fireEvent.click(await screen.findByRole("button", { name: "Trocar forma de pagamento" }));
  await waitFor(() => expect(api.quote).toHaveBeenCalledWith("event", "festa"));
  expect(api.call).toHaveBeenCalledWith({ action: "abandon", orderId: "order" });
  expect(screen.getByRole("radio", { name: "Cartão de crédito" })).toBeEnabled();
});
it("does not offer abandonment for an uncertain server order", async () => {
  api.recover.mockResolvedValue({ orderId: "order", environment: "sandbox", status: "criado", amountCents: 2900, planCode: "festa", paymentMethod: "pix", canAbandon: false });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await screen.findByRole("button", { name: "Fechar e avisar depois" });
  expect(screen.queryByRole("button", { name: "Trocar forma de pagamento" })).not.toBeInTheDocument();
});

async function fillCard() {
  fireEvent.click(await screen.findByRole("radio", { name: "Cartão de crédito" }));
  fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ .* com cartão$/ }));
  const fields = { "Nome no cartão": "Pessoa Teste", "CPF": "12345678901", "Número do cartão": "4111111111111111", "Validade": "12/35", "CVV": "123", "Telefone": "11999999999", "CEP": "01310100", "Rua": "Rua Teste", "Número do endereço": "1", "Bairro": "Centro", "Cidade": "São Paulo", "UF": "SP" };
  for (const [label, value] of Object.entries(fields)) fireEvent.change(await screen.findByLabelText(label), { target: { value } });
}
it("uses trusted production config and sends only tokens to the financial backend", async () => {
  api.config.mockResolvedValue({ enabled: true, environment: "production", publicId: "production-public", requires3DS: true });
  api.card.mockResolvedValue({ cardToken: "ctk_test", deviceId: "device", authentication: { authenticationId: "auth", cardId: "card" } });
  api.call.mockImplementation(async (body) => ({ orderId: "order", environment: "production", status: body.action === "reserve" ? "criado" : "pago", amountCents: 2900, planCode: "festa", canAbandon: body.action === "reserve" }));
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await fillCard(); fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ \d+$/ }));
  await screen.findByRole("heading", { name: "Pago." });
  expect(api.card.mock.calls[0][0]).toEqual({ publicId: "production-public", environment: "production" });
  const sent = api.call.mock.calls.find(([body]) => body.action === "submit")![0];
  expect(sent).toMatchObject({ cardToken: "ctk_test", authentication: { authenticationId: "auth", cardId: "card" } });
  expect(JSON.stringify(sent)).not.toContain("4111111111111111");
  expect(sent).not.toHaveProperty("cvv");
});
it("permits a fresh method after pre-submit 3DS failure only with server approval", async () => {
  api.config.mockResolvedValue({ enabled: true, environment: "production", publicId: "public", requires3DS: true });
  api.card.mockRejectedValue(new Error("3DS unavailable"));
  api.call.mockImplementation(async (body) => body.action === "abandon" ? { abandoned: true } : { orderId: "order", environment: "production", status: "criado", amountCents: 2900, planCode: "festa", canAbandon: true });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await fillCard(); fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ \d+$/ }));
  await screen.findByRole("alert");
  expect(api.call.mock.calls.some(([body]) => body.action === "submit")).toBe(false);
  expect(screen.getByLabelText("Número do cartão")).toHaveValue("");
  fireEvent.click(screen.getByRole("button", { name: "Trocar forma de pagamento" }));
  await waitFor(() => expect(screen.getByRole("radio", { name: "Pix" })).toBeInTheDocument());
  expect(api.quote).toHaveBeenCalledTimes(2);
});
it("preserves the order after uncertain submission and refuses stale abandonment approval", async () => {
  api.call.mockImplementation(async (body) => {
    if (body.action === "reserve") return { orderId: "order", environment: "sandbox", status: "criado", amountCents: 2900, planCode: "festa", canAbandon: true };
    throw new Error("response lost");
  });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ });
  fireEvent.change(screen.getByLabelText("CPF ou CNPJ"), { target: { value: "12345678901" } });
  fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ .* com Pix$/ }));
  await screen.findByRole("alert");
  expect(api.call).toHaveBeenCalledWith({ action: "status", orderId: "order" });
  expect(screen.queryByRole("button", { name: "Trocar forma de pagamento" })).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Confirmando com o banco" })).toBeInTheDocument();
});
it("rejects an invalid backend environment", async () => {
  api.config.mockResolvedValue({ enabled: true, environment: "invalid", publicId: "public", requires3DS: true });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await screen.findByText("Checkout indisponível");
  expect(api.recover).not.toHaveBeenCalled();
});

it("never confirms a sandbox receipt under trusted production config", async () => {
  api.config.mockResolvedValue({ enabled: true, environment: "production", publicId: "public", requires3DS: true });
  api.recover.mockResolvedValue({ orderId: "order", environment: "sandbox", status: "pago", amountCents: 2900, planCode: "festa", canAbandon: false });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await screen.findByRole("alert");
  expect(screen.queryByText("Pagamento confirmado")).not.toBeInTheDocument();
  expect(api.call).not.toHaveBeenCalled();
});
it("rejects a mismatched reservation before SDK invocation or financial submission", async () => {
  api.config.mockResolvedValue({ enabled: true, environment: "production", publicId: "public", requires3DS: true });
  api.call.mockResolvedValue({ orderId: "order", environment: "sandbox", status: "criado", amountCents: 2900, planCode: "festa", canAbandon: true });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await fillCard(); fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ \d+$/ }));
  await screen.findByRole("alert");
  expect(api.card).not.toHaveBeenCalled();
  expect(api.call.mock.calls.some(([body]) => body.action === "submit")).toBe(false);
});

it.each([undefined, "production"])("rejects recovered receipt environment %s under sandbox", async (environment) => {
  api.recover.mockResolvedValue({ orderId: "order", environment, status: "pago", amountCents: 2900, planCode: "festa" });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("outro ambiente");
  expect(screen.queryByText("Pagamento confirmado")).not.toBeInTheDocument();
});
it("rejects a mismatched financial response without displaying paid state", async () => {
  api.call.mockImplementation(async (body) => ({ orderId: "order", environment: body.action === "reserve" ? "sandbox" : "production", status: body.action === "reserve" ? "criado" : "pago", amountCents: 2900, planCode: "festa", canAbandon: true }));
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ });
  fireEvent.change(screen.getByLabelText("CPF ou CNPJ"), { target: { value: "12345678901" } });
  fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ .* com Pix$/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent("outro ambiente");
  expect(screen.queryByText("Pagamento confirmado")).not.toBeInTheDocument();
});
it("rejects a status receipt from another environment", async () => {
  api.recover.mockResolvedValue({ orderId: "order", environment: "sandbox", status: "pendente", amountCents: 2900, planCode: "festa", canAbandon: false });
  api.call.mockResolvedValue({ orderId: "order", environment: "production", status: "pago", amountCents: 2900, planCode: "festa", canAbandon: false });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  fireEvent.click(await screen.findByRole("button", { name: "Fechar e avisar depois" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("outro ambiente");
  expect(screen.queryByText("Pagamento confirmado")).not.toBeInTheDocument();
});
it("preserves the known backend environment conflict as a safe explicit message", async () => {
  const { ValidaPayEnvironmentConflictError } = await import("./validapay-client");
  api.recover.mockRejectedValue(new ValidaPayEnvironmentConflictError());
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("outro ambiente");
  expect(screen.queryByRole("button", { name: /^Pagar R\$ .* com Pix$/ })).not.toBeInTheDocument();
});
it("parses only the allowlisted backend conflict error", async () => {
  const realClient = await vi.importActual<typeof import("./validapay-client")>("./validapay-client");
  api.invoke.mockResolvedValue({ data: null, error: { context: new Response(JSON.stringify({ error: "pedido_outro_ambiente" }), { status: 409 }) } });
  await expect(realClient.sandboxCall({ action: "recover" })).rejects.toBeInstanceOf(realClient.ValidaPayEnvironmentConflictError);
  api.invoke.mockResolvedValue({ data: null, error: { context: new Response(JSON.stringify({ error: "sensitive backend detail" }), { status: 500 }) } });
  await expect(realClient.sandboxCall({ action: "recover" })).rejects.toThrow("Não foi possível confirmar");
});

const receipt = (extra = {}) => ({ orderId: "order", environment: "sandbox", status: "criado", planCode: "festa", amountCents: 2900, paymentMethod: "pix", canAbandon: true, ...extra });
it("clears obsolete submit errors when readback confirms paid", async () => {
  api.call.mockImplementation(async (body) => {
    if (body.action === "reserve") return receipt();
    if (body.action === "status") return receipt({ status: "pago", entitlementActive: true });
    throw new Error("response lost");
  });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ });
  fireEvent.change(screen.getByLabelText("CPF ou CNPJ"), { target: { value: "12345678901" } });
  fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ .* com Pix$/ }));
  await screen.findByRole("heading", { name: "Pago." });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
it("consults uncertain created card orders without requesting card data or another POST", async () => {
  api.recover.mockResolvedValue(receipt({ canAbandon: false, paymentMethod: "card" }));
  api.call.mockResolvedValue(receipt({ status: "pago", entitlementActive: true }));
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  fireEvent.click(await screen.findByRole("button", { name: "Fechar e avisar depois" }));
  await screen.findByRole("heading", { name: "Pago." });
  expect(screen.queryByLabelText("Número do cartão")).not.toBeInTheDocument();
  expect(api.call.mock.calls.map(([b]) => b.action)).toEqual(["status"]);
});
it.each(["quote", "recover", "config"] as const)("retries failed initial %s without financial calls", async (stage) => {
  api[stage].mockRejectedValueOnce(new Error("offline"));
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  fireEvent.click(await screen.findByRole("button", { name: "Tentar novamente" }));
  expect(await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ })).toBeEnabled();
  expect(api.call).not.toHaveBeenCalled();
});
it("shows and resumes the actual reserved plan instead of mixing the requested plan and amount", async () => {
  api.recover.mockResolvedValue(receipt());
  api.call.mockImplementation(async (body) => receipt({ status: body.action === "reserve" ? "criado" : "pendente" }));
  render(<ValidaPayCheckout eventId="event" planCode="grande" />);
  expect(await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ })).toBeInTheDocument();
  expect(screen.getByText(/Você já iniciou.*festa.*grande/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("CPF ou CNPJ"), { target: { value: "12345678901" } });
  fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ .* com Pix$/ }));
  await screen.findByText("Confirmando com o banco");
  expect(api.call.mock.calls[0][0]).toMatchObject({ planCode: "festa", method: "pix" });
});
it("shows paid but unfulfilled refund review without claiming activation", async () => {
  api.recover.mockResolvedValue(receipt({ status: "pago", needsRefund: true, entitlementActive: false }));
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  expect(await screen.findByText(/devolução.*análise/)).toBeInTheDocument();
  expect(screen.getByText(/não foi liberado/)).toBeInTheDocument();
});
it.each([
  ["ja_incluido", "já está incluído"], ["evento_encerrado", "evento foi encerrado"], ["plano_inativo", "plano não está disponível"],
])("explains an unavailable quote: %s", async (reason, message) => {
  api.quote.mockResolvedValue({ payable: false, reason, amountCents: 0 });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.getByRole("button", { name: "Voltar" })).toBeInTheDocument();
  expect(api.call).not.toHaveBeenCalled();
});
it("does not submit a newly discovered reservation for another plan", async () => {
  api.call.mockResolvedValue(receipt({ planCode: "celebracao", amountCents: 2900 }));
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ });
  fireEvent.change(screen.getByLabelText("CPF ou CNPJ"), { target: { value: "12345678901" } });
  fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ .* com Pix$/ }));
  await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ });
  expect(api.call.mock.calls.map(([b]) => b.action)).toEqual(["reserve"]);
});
it("preserves an open-order conflict as safe recovery guidance", async () => {
  const realClient = await vi.importActual<typeof import("./validapay-client")>("./validapay-client");
  api.invoke.mockResolvedValue({ data: null, error: { context: new Response(JSON.stringify({ error: "pedido_aberto" }), { status: 409 }) } });
  const { ValidaPayOpenOrderError } = realClient;
  await expect(realClient.sandboxCall({ action: "reserve" })).rejects.toBeInstanceOf(ValidaPayOpenOrderError);
});
it("reads back an order opened concurrently instead of repeating the financial action", async () => {
  const { ValidaPayOpenOrderError } = await import("./validapay-client");
  api.recover.mockResolvedValueOnce(null).mockResolvedValue(receipt({ planCode: "celebracao" }));
  api.call.mockImplementation(async () => { throw new ValidaPayOpenOrderError(); });
  render(<ValidaPayCheckout eventId="event" planCode="festa" />);
  await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ });
  fireEvent.change(screen.getByLabelText("CPF ou CNPJ"), { target: { value: "12345678901" } });
  fireEvent.click(screen.getByRole("button", { name: /^Pagar R\$ .* com Pix$/ }));
  await screen.findByRole("button", { name: /^Pagar R\$ .* com Pix$/ });
  expect(api.call.mock.calls.map(([b]) => b.action)).toEqual(["reserve"]);
});
