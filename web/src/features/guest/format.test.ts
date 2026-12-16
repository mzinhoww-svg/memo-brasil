import { describe, expect, it } from "vitest";
import { revealShort } from "./format";

// P2: a hora da revelação à vista, embaixo do título da Festa, das Fotos e de Você.
describe("revealShort", () => {
  // domingo, 15/03/2026, 12:00 em Cuiabá (UTC-4)
  const at = Date.UTC(2026, 2, 15, 16, 0);
  const e = { revealEnabled: true, revealAt: at, timezone: "America/Cuiaba" };
  it("antes: dia curto e hora no fuso do evento", () => expect(revealShort(e, false)).toBe("Revela dom, 12:00"));
  it("depois: no passado", () => expect(revealShort(e, true)).toBe("Revelou dom, 12:00"));
  it("sem revelação: as fotos aparecem na hora", () => {
    expect(revealShort({ ...e, revealEnabled: false }, false)).toBe("Fotos aparecem na hora");
    expect(revealShort({ ...e, revealAt: null }, false)).toBe("Fotos aparecem na hora");
  });
});
