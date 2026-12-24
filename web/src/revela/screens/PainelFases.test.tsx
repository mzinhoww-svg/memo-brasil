import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { EtapaPainel } from "@/features/admin/bloco-principal";
import { PainelFases, painelFasesExemplo } from "./PainelFases";

const FASES: EtapaPainel[] = ["preparar", "festa", "laboratorio", "revelado"];
const etapas = () => within(screen.getByRole("list", { name: "Fases do evento" })).getAllByRole("listitem");

describe("painel por fases", () => {
  it.each(FASES)("%s: um só botão cheio, sem laboratório e sem 12 meses", (fase) => {
    const { container } = render(<PainelFases {...painelFasesExemplo(fase)} />);
    expect(container.querySelectorAll(".rv-btn--primary, .rv-btn--cta, .rv-btn--whatsapp")).toHaveLength(1);
    expect(container.textContent).not.toMatch(/laborat|12 meses/i);
    expect(etapas().map((e) => e.querySelector("b")?.textContent)).toEqual(["Preparar", "Festa", "Filme", "Revelado"]);
    expect(etapas()[FASES.indexOf(fase)]).toHaveAttribute("aria-current", "step");
    const bloco = container.querySelector(".pr-hero")!;
    expect(bloco).toHaveAttribute("data-fase", fase === "revelado" ? "revelada" : "guardada");
    expect(bloco.querySelector(".pr-hero-k svg")).not.toBeNull();
  });
  it.each(FASES)("sem revelação, em %s: nunca azul e três etapas", (fase) => {
    const { container } = render(<PainelFases {...painelFasesExemplo(fase)} semRevelacao />);
    expect(container.querySelector(".pr-hero")).toHaveAttribute("data-fase", "revelada");
    expect(etapas().map((e) => e.querySelector("b")?.textContent)).toEqual(["Preparar", "Festa", "Depois"]);
  });
  it("faixa de fotos: guardada é quadro azul com cadeado; revelada mostra a foto, e a que ainda carrega fica neutra", () => {
    const faixa = (c: HTMLElement) => [...c.querySelectorAll(".pr-tira__filme span")];
    const azul = render(<PainelFases {...painelFasesExemplo("festa")} recentes={[{ id: "a" }, { id: "b" }]} />);
    expect(screen.getByRole("heading", { name: "No filme" })).toBeInTheDocument();
    expect(faixa(azul.container).map((q) => [q.getAttribute("data-fase"), !!q.querySelector("svg"), !!q.querySelector("img")])).toEqual([["guardada", true, false], ["guardada", true, false]]);
    azul.unmount();
    const aberta = render(<PainelFases {...painelFasesExemplo("revelado")} recentes={[{ id: "a", src: "a.webp" }, { id: "b" }]} />);
    expect(screen.getByRole("heading", { name: "Últimas fotos" })).toBeInTheDocument();
    expect(faixa(aberta.container).map((q) => [!!q.querySelector("svg"), !!q.querySelector("img")])).toEqual([[false, true], [false, false]]);
  });
  it("sem fotos, a faixa não aparece", () => {
    const { container } = render(<PainelFases {...painelFasesExemplo("festa")} recentes={[]} />);
    expect(container.querySelector(".pr-tira")).toBeNull();
  });
});
