import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PagamentoFalhou } from "./PagamentoFalhou";

describe("pagamento que não passou", () => {
  it("não usa a foto guardada", () => {
    const { container } = render(<PagamentoFalhou />);
    expect(container.querySelector(".rv-print--back")).toBeNull();
    expect(screen.getByTestId("carimbo-falha")).toHaveTextContent("Recusado");
  });
  it("o ícone do botão segue o texto", () => {
    render(<PagamentoFalhou primary="Tentar de novo" secondary="Usar outro cartão" />);
    expect(screen.getByRole("button", { name: "Tentar de novo" }).querySelector("svg")).toBeNull();
    expect(screen.getByRole("button", { name: "Usar outro cartão" }).querySelector("svg")).not.toBeNull();
  });
});
