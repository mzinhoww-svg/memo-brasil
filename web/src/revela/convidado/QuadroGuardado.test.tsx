import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EtiquetaFase } from "./EtiquetaFase";
import { QuadroGuardado } from "./QuadroGuardado";

describe("foto guardada", () => {
  it("diz a pose e a hora, traz o cadeado e nunca uma imagem", () => {
    const { container } = render(<QuadroGuardado pose={3} hora="21:40" />);
    expect(screen.getByRole("img", { name: "Pose 3, tirada às 21:40, guardada" })).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
    expect(container.querySelector("img, picture, canvas, [style*='url(']")).toBeNull();
  });
  it("a cor nunca aparece sem palavra e ícone", () => {
    const { container, rerender } = render(<EtiquetaFase fase="guardada" />);
    expect(screen.getByTestId("etiqueta-fase").textContent).toBe("No filme");
    expect(container.querySelector("svg")).not.toBeNull();
    rerender(<EtiquetaFase fase="revelada" />);
    expect(screen.getByTestId("etiqueta-fase").textContent).toBe("Reveladas");
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
