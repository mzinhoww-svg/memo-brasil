import { afterEach, expect, it, vi } from "vitest";
import { apagarNome, guardarNome, lerNome } from "./nome-do-site";

afterEach(() => { vi.restoreAllMocks(); sessionStorage.clear(); });

it("guarda sem espaços nas pontas e até 60 letras; vazio apaga", () => {
  expect(lerNome()).toBe("");
  guardarNome("  Bia e Rafa  ");
  expect(lerNome()).toBe("Bia e Rafa");
  guardarNome("x".repeat(80));
  expect(lerNome()).toHaveLength(60);
  guardarNome("   ");
  expect(lerNome()).toBe("");
  guardarNome("Bia");
  apagarNome();
  expect(lerNome()).toBe("");
});

it("navegador sem armazenamento não quebra a tela", () => {
  for (const m of ["getItem", "setItem", "removeItem"] as const) vi.spyOn(Storage.prototype, m).mockImplementation(() => { throw new Error("bloqueado"); });
  expect(() => { guardarNome("Bia"); apagarNome(); }).not.toThrow();
  expect(lerNome()).toBe("");
});
