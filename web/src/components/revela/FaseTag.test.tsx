import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { computeRevealStatus, faseDe } from "@/domain/reveal";
import { FaseTag } from "./FaseTag";

const semRevelacao = { revealEnabled: false, revealAt: null, revealedAt: null };
const marcada = { revealEnabled: true, revealAt: 1000, revealedAt: null };
const fase = (e: Parameters<typeof computeRevealStatus>[0], agora: number) => faseDe(computeRevealStatus(e, agora));

describe("fase do evento", () => {
  it("quem não usa revelação nunca é guardada, nem antes da festa", () => {
    expect(fase(semRevelacao, 0)).toBe("revelada");
  });
  it("guardada até a hora marcada, revelada depois ou quando revelam antes", () => {
    expect(fase(marcada, 999)).toBe("guardada");
    expect(fase(marcada, 1000)).toBe("revelada");
    expect(fase({ ...marcada, revealedAt: 500 }, 600)).toBe("revelada");
  });
  it.each([["guardada", "No filme"], ["revelada", "Reveladas"]] as const)("etiqueta %s: cor com ícone e palavra", (f, palavra) => {
    render(<FaseTag fase={f} />);
    const tag = screen.getByTestId("etiqueta-fase");
    expect(tag).toHaveTextContent(palavra);
    expect(tag).toHaveAttribute("data-fase", f);
    expect(tag.querySelector("svg")).not.toBeNull();
  });
});
