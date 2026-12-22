import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/** "Laboratório" virou "filme" em tudo que se lê. Nome de arquivo, rota de /dev e identificador (sem acento) podem ficar. */
const SRC = join(__dirname, "..");
const FORA = /^(?:app\/(?:termos|privacidade)|features\/(?:legal|whatsapp))\//;

describe("texto das telas", () => {
  it("nenhuma tela fala em laboratório", () => {
    const achados = readdirSync(SRC, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && /\.(css|tsx?)$/.test(f.name) && !/\.test\.tsx?$/.test(f.name))
      .map((f) => join(f.parentPath, f.name))
      .filter((f) => !FORA.test(relative(SRC, f)))
      .filter((f) => /laborat[óÓ]rio|\b(?:no|do|o) laboratorio/i.test(readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")));
    expect(achados.map((f) => relative(SRC, f))).toEqual([]);
  });
});
