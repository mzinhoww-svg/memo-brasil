import { describe, expect, it } from "vitest";
import { valor } from "./ler-tokens";

type Tema = "escuro" | "claro";
const SUPERFICIES = ["--bg", "--surface-1", "--surface-2", "--surface-3"];
const TEXTOS = ["--ink", "--ink-muted", "--ink-faint", "--acao", "--guardado-texto", "--revelado-texto", "--danger", "--success"];
const PARES: [string, string][] = [
  ["--sobre-acao", "--acao"], ["--sobre-selecao", "--selecao"], ["--ink", "--acao-suave"],
  ["--sobre-fase", "--guardado"], ["--sobre-fase", "--revelado"], ["--on-paper", "--paper"], ["--paper-ink", "--paper"],
];
/** Pares proibidos: não usar o token sobre essa superfície. As duas primeiras estão na especificação; as outras saíram desta conta. */
const EXCECOES = [
  "escuro --ink-faint sobre --surface-3", "claro --contorno sobre --surface-3",
  "escuro --contorno sobre --surface-2", "escuro --contorno sobre --surface-3", "escuro --danger sobre --surface-3",
];

function luminancia(hex: string): number {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`cor sem conta: ${hex}`);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function razao(tema: Tema, frente: string, fundo: string): number {
  const [a, b] = [luminancia(valor(tema, frente)), luminancia(valor(tema, fundo))];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
function abaixo(tema: Tema): string[] {
  const contas: [string, string, number][] = [
    ...SUPERFICIES.flatMap((s) => TEXTOS.map((t): [string, string, number] => [t, s, 4.5])),
    ...SUPERFICIES.flatMap((s) => ["--contorno", "--focus"].map((t): [string, string, number] => [t, s, 3])),
    ...PARES.map(([t, f]): [string, string, number] => [t, f, 4.5]),
  ];
  return contas.filter(([t, f, minimo]) => razao(tema, t, f) < minimo).map(([t, f]) => `${tema} ${t} sobre ${f}`);
}

describe("tokens: contraste AA", () => {
  it("só os pares proibidos ficam abaixo do mínimo", () => {
    expect([...abaixo("escuro"), ...abaixo("claro")].sort()).toEqual([...EXCECOES].sort());
  });
});
