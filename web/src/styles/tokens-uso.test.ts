import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");
const semComentario = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const fontes = readdirSync(SRC, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && /\.(css|tsx?)$/.test(f.name) && !/\.test\.tsx?$/.test(f.name))
  .map((f) => ({ nome: f.name, texto: semComentario(readFileSync(join(f.parentPath, f.name), "utf8")) }));
const tudo = fontes.map((f) => f.texto).join("\n");
const css = fontes.filter((f) => f.nome.endsWith(".css")).map((f) => f.texto).join("\n");
const conta = (padrao: RegExp) => [...tudo.matchAll(padrao)].reduce((m, [, nome]) => m.set(nome, (m.get(nome) ?? 0) + 1), new Map<string, number>());

/** Sem uso de propósito: as cores das embalagens documentam os impressos e as texturas 3D; `--color-*` é do Tailwind. */
const RESERVADOS = /^--(?:wrap|color)-/;

describe("uso dos tokens", () => {
  const definidos = conta(/(?<![\w-])(--[a-z][\w-]*)["']?\]?\s*:/gi);
  it("todo token definido no CSS é usado", () => {
    const citados = conta(/(?<![\w-])(--[a-z][\w-]*)/gi);
    const noCss = new Set([...css.matchAll(/(?<![\w-])(--[a-z][\w-]*)\s*:/gi)].map((m) => m[1]));
    expect([...noCss].filter((t) => !RESERVADOS.test(t) && citados.get(t) === definidos.get(t))).toEqual([]);
  });
  it("todo var() sem reserva aponta para um token que existe", () => {
    const pedidos = [...conta(/var\((--[a-z][\w-]*)\s*\)/gi).keys()];
    const doNext = ["--font-dela", "--font-mplus"]; // next/font, em app/layout.tsx
    expect(pedidos.filter((t) => !definidos.has(t) && !doNext.includes(t))).toEqual([]);
  });
});
