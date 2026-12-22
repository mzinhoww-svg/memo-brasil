import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { faseDe } from "@/domain/reveal";
import { EventTheme } from "./EventTheme";

describe("fase do evento", () => {
  it("só é guardada enquanto a revelação está por vir; sem revelação nasce revelada", () => {
    expect(faseDe("pendente")).toBe("guardada");
    expect(faseDe("revelada")).toBe("revelada");
    expect(faseDe("desativada")).toBe("revelada");
  });
  it("o tema escreve a fase no elemento que carrega as cores", () => {
    const { container, rerender } = render(<EventTheme wrap="festa" fase="guardada">oi</EventTheme>);
    expect(container.querySelector("[data-fase]")?.getAttribute("data-fase")).toBe("guardada");
    rerender(<EventTheme wrap="festa" fase="revelada">oi</EventTheme>);
    expect(container.querySelector("[data-fase]")?.getAttribute("data-fase")).toBe("revelada");
  });
});
