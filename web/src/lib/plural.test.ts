import { describe, expect, it } from "vitest";
import { plural, suasFotos } from "./plural";

describe("plural", () => {
  it("1 usa o singular; 0 e demais usam o plural (pt-BR)", () => {
    expect(plural(1, "foto", "fotos")).toBe("foto");
    expect(plural(0, "foto", "fotos")).toBe("fotos");
    expect(plural(2, "foto", "fotos")).toBe("fotos");
    expect(plural(1, "convidado entrou", "convidados entraram")).toBe("convidado entrou");
  });
});

it("a frase sobre as fotos da pessoa concorda com o número, e zero não vira \"suas 0 fotos\"", () => {
  const f = (n: number) => suasFotos(n, "está guardada.", "estão guardadas.");
  expect(f(0)).toBe("Você não tirou nenhuma foto.");
  expect(f(1)).toBe("Sua foto está guardada.");
  expect(f(1200)).toBe("Suas 1.200 fotos estão guardadas.");
});
