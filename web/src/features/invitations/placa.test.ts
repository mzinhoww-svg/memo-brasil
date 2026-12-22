import { beforeEach, describe, expect, it } from "vitest";
import { ajustar, guardarPlaca, lerPlaca, placaArquivo, quebrar } from "./placa";

const medir = (t: string) => t.length * 10;
beforeEach(() => localStorage.clear());

describe("placa", () => {
  it("quebra por palavra e respeita a quebra digitada", () => {
    expect(quebrar("um dois tres", 70, medir)).toEqual(["um dois", "tres"]);
    expect(quebrar("um\ndois", 700, medir)).toEqual(["um", "dois"]);
  });
  it("diminui a letra até caber na caixa e para no mínimo", () => {
    const m = (t: string, s: number) => t.length * s;
    const r = ajustar("abcd efgh", 200, 400, 100, 10, 1, m);
    expect(r.tamanho).toBeLessThanOrEqual(50);
    expect(Math.max(...r.linhas.map((l) => m(l, r.tamanho)))).toBeLessThanOrEqual(200);
    expect(ajustar("palavraenorme", 20, 20, 100, 40, 1, m).tamanho).toBe(40);
  });
  it("guarda e lê o texto por evento, e ignora o que não reconhece", () => {
    guardarPlaca("placa", "e1", { frase: "Oi", texto: "Aponte", cor: "preta" });
    expect(lerPlaca("placa", "e1")).toEqual({ frase: "Oi", texto: "Aponte", cor: "preta" });
    expect(lerPlaca("placa", "e2")).toEqual({});
    localStorage.setItem("revela:placa:e3", '{"cor":"roxa","frase":3}');
    expect(lerPlaca("placa", "e3")).toEqual({});
    localStorage.setItem("revela:placa:e4", "{quebrado");
    expect(lerPlaca("placa", "e4")).toEqual({});
  });
  it("nome do arquivo sem acento, com a mesa", () => expect(placaArquivo("placa", "Júlia & Zé", "Mesa 03")).toBe("placa-julia-e-ze-mesa-03.png"));
});
