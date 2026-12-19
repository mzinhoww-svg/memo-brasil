import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FotosGaleria, type GaleriaFoto } from "./FotosGaleria";

const foto = (id: string, author: string, status: string | null = null): GaleriaFoto =>
  ({ id, thumb: `https://x/${id}.thumb`, full: `https://x/${id}`, author, when: "17/12/2026 10:00", moment: "Agora", caption: null, status, reports: 0 });

describe("galeria de fotos da festa (Master)", () => {
  it("mostra a grade, marca oculta/removida e abre, navega e fecha a foto", () => {
    render(<FotosGaleria fotos={[foto("a", "Ana"), foto("b", "Bia", "removida")]} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("removida")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Foto de Ana/ }));
    expect(screen.getByText("1 de 2")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Original/, hidden: true }).getAttribute("href")).toBe("https://x/a");
    fireEvent.click(screen.getByRole("button", { name: "Próxima foto", hidden: true }));
    expect(screen.getByText("2 de 2")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Próxima foto", hidden: true }));
    expect(screen.getByText("1 de 2")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Fechar", hidden: true }));
    expect(screen.queryByText("1 de 2")).toBeNull();
  });
});
