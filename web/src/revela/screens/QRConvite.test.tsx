import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QRConvite } from "./QRConvite";

describe("placa de mesa", () => {
  it("a frase e a instrução são editáveis e a prévia acompanha", () => {
    const { container } = render(<QRConvite />);
    fireEvent.change(screen.getByLabelText("Frase grande"), { target: { value: "Mesa da Vó" } });
    fireEvent.change(screen.getByLabelText("Instrução para o convidado"), { target: { value: "Aponte e entre." } });
    expect(container.querySelector("canvas")).toHaveAttribute("aria-label", "Prévia: Mesa da Vó Aponte e entre.");
  });
  it("tocar numa ideia troca a frase; a cor troca a placa", () => {
    const { container } = render(<QRConvite />);
    fireEvent.click(screen.getByRole("button", { name: "Esta mesa também é fotógrafa." }));
    expect(screen.getByLabelText("Frase grande")).toHaveValue("Esta mesa também é fotógrafa.");
    fireEvent.click(screen.getByRole("radio", { name: "Laranja" }));
    expect(container.querySelector("canvas")).toHaveAttribute("data-cor", "laranja");
  });
  it("sem frase não baixa; baixando mostra que está preparando", () => {
    const valor = { frase: " ", texto: "x", cor: "azul" as const };
    const { rerender } = render(<QRConvite valor={valor} />);
    expect(screen.getByRole("button", { name: "Baixar a placa" })).toBeDisabled();
    rerender(<QRConvite valor={{ ...valor, frase: "Oi" }} baixando />);
    expect(screen.getByRole("button", { name: "Preparando…" })).toHaveAttribute("aria-busy", "true");
  });
  it("evento com mesas oferece a escolha da mesa; sem mesas, não", () => {
    const onMesa = vi.fn();
    const { rerender } = render(<QRConvite mesas={["Mesa 01", "Mesa 02"]} onMesa={onMesa} />);
    fireEvent.change(screen.getByLabelText("Mesa"), { target: { value: "Mesa 02" } });
    expect(onMesa).toHaveBeenCalledWith("Mesa 02");
    rerender(<QRConvite />);
    expect(screen.queryByLabelText("Mesa")).toBeNull();
  });
});
