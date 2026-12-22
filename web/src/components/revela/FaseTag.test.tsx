import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FaseTag, faseDe } from "./FaseTag";

const semRevelacao = { revealEnabled: false, revealAt: null, revealedAt: null };
const marcada = { revealEnabled: true, revealAt: 1000, revealedAt: null };

describe("fase do evento", () => {
  it("quem não usa revelação nunca é guardada, nem antes da festa", () => {
    expect(faseDe(semRevelacao, 0)).toBe("revelada");
  });
  it("guardada até a hora marcada, revelada depois ou quando revelam antes", () => {
    expect(faseDe(marcada, 999)).toBe("guardada");
    expect(faseDe(marcada, 1000)).toBe("revelada");
    expect(faseDe({ ...marcada, revealedAt: 500 }, 600)).toBe("revelada");
  });
  it.each([["guardada", "Guardada"], ["revelada", "Revelada"]] as const)("etiqueta %s: cor com ícone e palavra", (fase, palavra) => {
    render(<FaseTag fase={fase} />);
    const tag = screen.getByText(palavra);
    expect(tag).toHaveAttribute("data-fase", fase);
    expect(tag.querySelector("svg")).not.toBeNull();
  });
});
