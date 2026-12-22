import { describe, expect, it } from "vitest";
import { BLOCOS } from "./ler-tokens";

describe("tokens: paridade dos temas", () => {
  it("os dois blocos claros são iguais", () => {
    expect(BLOCOS.claroAnfitriao).toEqual(BLOCOS.claroSite);
  });
  it("todo token do escuro existe no claro, e nenhum a mais", () => {
    expect(Object.keys(BLOCOS.claroSite).sort()).toEqual(Object.keys(BLOCOS.escuro).sort());
  });
});
