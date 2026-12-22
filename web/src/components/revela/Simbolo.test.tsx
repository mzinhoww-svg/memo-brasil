import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Simbolo } from "./Simbolo";

describe("Simbolo", () => {
  it("sem título é decorativo; com título vira imagem com nome", () => {
    const { container, rerender } = render(<Simbolo />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    rerender(<Simbolo titulo="Revela" />);
    expect(screen.getByRole("img", { name: "Revela" })).not.toHaveAttribute("aria-hidden");
  });
  it("em uma cor só usa a cor do texto; na marca usa azul e laranja", () => {
    const { container, rerender } = render(<Simbolo cor="atual" />);
    expect(container.innerHTML).toContain("currentColor");
    expect(container.innerHTML).not.toContain("--revelado");
    rerender(<Simbolo />);
    expect(container.innerHTML).toContain("--guardado");
    expect(container.innerHTML).toContain("--revelado");
  });
});
