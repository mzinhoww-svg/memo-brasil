import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PopupOferta, type PopupOfertaProps } from "./PopupOferta";
import { fotosDoEvento, textosDoPopup } from "./upsell-copy";

const textos = textosDoPopup({
  kind: "antes_de_pagar", laterCents: 2000, gift: true, expiresAt: "2026-12-26T13:00:00Z",
  from: { code: "ate50", amountCents: 990, maxGuests: 50, maxShots: 36 }, to: { code: "ate150", amountCents: 1990, listCents: 2990, maxGuests: 150, maxShots: 36 },
}, "America/Sao_Paulo");

function abrir(props: Partial<PopupOfertaProps> = {}) {
  const onAccept = vi.fn(), onStay = vi.fn();
  render(<PopupOferta textos={textos} fotos={fotosDoEvento("festa", "festa")} onAccept={onAccept} onStay={onStay} {...props} />);
  return { onAccept, onStay, dialogo: screen.getByRole("dialog") };
}
const botao = (name: RegExp) => screen.getByRole("button", { name });

describe("PopupOferta", () => {
  it("tem o nome do título, começa com o foco no X e lê o balão antes do título", () => {
    abrir();
    expect(screen.getByRole("dialog", { name: /^Por mais R\$\s10,\scabem 150 convidados$/ })).toBeInTheDocument();
    expect(botao(/Fechar/)).toHaveFocus();
    expect(screen.getByText("Espera aí!").compareDocumentPosition(screen.getByRole("heading"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it.each<[string, (d: HTMLElement) => void]>([
    ["X", () => fireEvent.click(botao(/Fechar/))],
    ["Esc", () => fireEvent.keyDown(document, { key: "Escape" })],
    ["toque fora", (d) => fireEvent.mouseDown(d.parentElement!)],
    ["botão 2", () => fireEvent.click(botao(/Fico com 50/))],
  ])("%s fica com o plano, uma vez, sem aceitar", (_nome, agir) => {
    const { onAccept, onStay, dialogo } = abrir();
    agir(dialogo);
    expect(onStay).toHaveBeenCalledTimes(1);
    expect(onAccept).not.toHaveBeenCalled();
  });

  it("botão 1 aceita", () => {
    const { onAccept, onStay } = abrir();
    fireEvent.click(botao(/Quero 150 por R\$\s19,90/));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onStay).not.toHaveBeenCalled();
  });

  it("no painel, o botão 2 leva ao plano de 50 e o X só fecha", () => {
    const onSecondary = vi.fn();
    const { onStay } = abrir({ onSecondary });
    fireEvent.click(botao(/Fico com 50/));
    expect(onSecondary).toHaveBeenCalledTimes(1);
    expect(onStay).not.toHaveBeenCalled();
    fireEvent.click(botao(/Fechar/));
    expect(onStay).toHaveBeenCalledTimes(1);
  });

  it("enquanto troca de plano, avisa e nada responde nem fecha", () => {
    const { onAccept, onStay, dialogo } = abrir({ busy: true });
    expect(botao(/Abrindo pagamento…/)).toHaveAttribute("aria-busy", "true");
    for (const b of screen.getAllByRole("button")) { expect(b).toBeDisabled(); fireEvent.click(b); }
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.mouseDown(dialogo.parentElement!);
    expect(onAccept).not.toHaveBeenCalled();
    expect(onStay).not.toHaveBeenCalled();
  });

  it("o erro é anunciado e os botões continuam livres", () => {
    abrir({ error: "Não deu para abrir. Tente de novo." });
    expect(screen.getByRole("alert")).toHaveTextContent("Não deu para abrir. Tente de novo.");
    expect(botao(/Quero 150/)).toBeEnabled();
  });

  it("o preço antigo é lido como preço antigo", () => {
    const { dialogo } = abrir();
    expect(dialogo.querySelector("s")!.parentElement!.textContent!.replace(/\s/g, " ")).toBe("Até 150: de R$ 29,90 por R$ 19,90");
  });

  it("uma foto que não carrega esconde a fileira inteira", () => {
    const { dialogo } = abrir();
    const fotos = dialogo.querySelectorAll('img[src*="/demo/"]');
    expect(fotos).toHaveLength(3);
    fireEvent.error(fotos[1]);
    expect(dialogo.querySelector('img[src*="/demo/"]')).toBeNull();
    expect(botao(/Quero 150/)).toBeInTheDocument();
  });
});
