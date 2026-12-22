import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WelcomeOffer } from "./WelcomeOffer";

const EV = "11111111-1111-4111-8111-111111111111";
const inH = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

describe("WelcomeOffer (presente de boas-vindas, régua item 1)", () => {
  it("mostra preço com desconto, preço cheio e link para o plano até 150", async () => {
    const load = vi.fn(async () => ({ percent: 20, expiresAt: inH(72), kind: "boas_vindas" as const, listCents: 14700, amountCents: 11760 }));
    render(<WelcomeOffer eventId={EV} mode="claim" load={load} />);
    const card = await screen.findByTestId("presente-boas-vindas");
    expect(card).toHaveTextContent("Presente por criar a câmera");
    expect(card).toHaveTextContent(/R\$\s?117,60/);
    expect(card).toHaveTextContent(/R\$\s?147,00/);
    expect(card).toHaveTextContent("Até 150 convidados");
    expect(screen.getByRole("link", { name: "Quero 150 convidados" })).toHaveAttribute(
      "href", `/painel/${EV}/plano?plano=ate150&utm_source=app&utm_medium=presente&utm_campaign=boas_vindas`);
    expect(load).toHaveBeenCalledWith(EV);
  });

  it("não mostra a oferta de limite (essa fica no aviso de limite)", async () => {
    const load = vi.fn(async () => ({ percent: 20, expiresAt: inH(48), kind: "limite" as const }));
    render(<WelcomeOffer eventId={EV} mode="show" load={load} />);
    await waitFor(() => expect(load).toHaveBeenCalled());
    expect(screen.queryByTestId("presente-boas-vindas")).toBeNull();
  });

  it("não mostra presente vencido nem quando não há presente", async () => {
    const vencido = vi.fn(async () => ({ percent: 20, expiresAt: inH(-1), kind: "boas_vindas" as const }));
    const { unmount } = render(<WelcomeOffer eventId={EV} mode="show" load={vencido} />);
    await waitFor(() => expect(vencido).toHaveBeenCalled());
    expect(screen.queryByTestId("presente-boas-vindas")).toBeNull();
    unmount();
    const nada = vi.fn(async () => null);
    render(<WelcomeOffer eventId={EV} mode="show" load={nada} />);
    await waitFor(() => expect(nada).toHaveBeenCalled());
    expect(screen.queryByTestId("presente-boas-vindas")).toBeNull();
  });

  it("sem o texto de preço, cai para o percentual", async () => {
    const load = vi.fn(async () => ({ percent: 20, expiresAt: inH(10), kind: "boas_vindas" as const }));
    render(<WelcomeOffer eventId={EV} mode="show" load={load} />);
    expect(await screen.findByText("20% de desconto")).toBeInTheDocument();
  });
});
