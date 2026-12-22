import { afterEach, describe, expect, it, vi } from "vitest";
import { abrirAsFotos, comPrimeiras } from "./primeiras";

const fotos = ["a", "b", "c", "d"].map((id) => ({ id }));
const ids = (l: { id: string }[]) => l.map((f) => f.id).join("");

describe("da revelação às fotos", () => {
  afterEach(() => { document.body.innerHTML = ""; Reflect.deleteProperty(document, "startViewTransition"); });
  it("as fotos da cena abrem a lista; o resto mantém a ordem, e foto que saiu da festa não deixa buraco", () => {
    expect(ids(comPrimeiras(fotos, ["c", "a"]))).toBe("cabd");
    expect(ids(comPrimeiras(fotos, ["x", "d"]))).toBe("dabc");
    expect(comPrimeiras(fotos, [])).toBe(fotos);
    expect(comPrimeiras(fotos, ["x"])).toBe(fotos);
  });
  it("cada foto da mesa e a miniatura dela levam o mesmo nome, e nada fica marcado no fim", async () => {
    document.body.innerHTML = '<div data-revelou="c"></div><div data-revelou="a"></div>';
    const nome = (s: string) => document.querySelector<HTMLElement>(s)!.style.viewTransitionName;
    const antes: string[] = [], depois: string[] = [];
    Object.assign(document, { startViewTransition: (cb: () => void) => {
      antes.push(nome('[data-revelou="c"]'), nome('[data-revelou="a"]'));
      cb();
      depois.push(nome('[data-cv-photo="c"]'), nome('[data-cv-photo="a"]'), nome('[data-cv-photo="b"]'));
      return { finished: Promise.resolve() };
    } });
    await abrirAsFotos(["c", "a"], () => { document.body.innerHTML = ["a", "b", "c"].map((i) => `<i data-cv-photo="${i}"></i>`).join(""); });
    expect(antes).toEqual(["rv-foto-0", "rv-foto-1"]);
    expect(depois).toEqual(["rv-foto-0", "rv-foto-1", ""]);
    expect(nome('[data-cv-photo="c"]')).toBe("");
  });
  it("sem View Transitions a lista abre na hora", async () => {
    const abrir = vi.fn();
    await abrirAsFotos(["a"], abrir);
    expect(abrir).toHaveBeenCalledOnce();
  });
});
