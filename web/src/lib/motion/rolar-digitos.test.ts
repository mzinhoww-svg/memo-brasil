import { describe, expect, it } from "vitest";
import { passosDosDigitos, rolarDigitos } from "./rolar-digitos";

describe("dígitos que rolam", () => {
  it("só as casas que mudam rolam, contando do antigo ao novo e alinhadas pela direita", () => {
    expect(passosDosDigitos("R$ 19,90", "R$ 53,90")).toEqual([null, null, null, ["1", "2", "3", "4", "5"], ["9", "8", "7", "6", "5", "4", "3"], null, null, null]);
    expect(passosDosDigitos("99", "101")).toEqual([["0", "1"], ["9", "8", "7", "6", "5", "4", "3", "2", "1", "0"], ["9", "8", "7", "6", "5", "4", "3", "2", "1"]]);
    expect(passosDosDigitos("Grátis", "R$ 20")).toEqual([null, null, null, ["0", "1", "2"], null].map((x, i) => (i === 4 ? ["0"] : x)));
  });
  it("onde não dá para animar, o texto fica como está", () => {
    const b = document.createElement("b");
    b.textContent = "12";
    rolarDigitos(b, "11", "12")();
    expect(b.outerHTML).toBe("<b>12</b>");
  });
});
