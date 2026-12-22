import { afterEach, describe, expect, it, vi } from "vitest";
import { revealMoment } from "@/lib/motion/revela-motion";
import { setVibrarLigado, vibrarLigado } from "./vibrar";

describe("vibração (disparo e revelação)", () => {
  afterEach(() => { window.localStorage.clear(); vi.restoreAllMocks(); });
  it("vem ligada e a pessoa desliga em Você", () => {
    expect(vibrarLigado()).toBe(true);
    setVibrarLigado(false);
    expect(vibrarLigado()).toBe(false);
  });
  it("desligada, a revelação não vibra", async () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    // movimento reduzido: a cena não anima e só a vibração importa aqui
    Object.defineProperty(window, "matchMedia", { value: () => ({ matches: true }), configurable: true });
    const el = document.createElement("div");
    const canvas = document.createElement("canvas");
    await revealMoment({ capa: el, cor: el, title: el, canvas });
    expect(vibrate).toHaveBeenCalledTimes(1);
    setVibrarLigado(false);
    await revealMoment({ capa: el, cor: el, title: el, canvas });
    expect(vibrate).toHaveBeenCalledTimes(1);
  });
});
