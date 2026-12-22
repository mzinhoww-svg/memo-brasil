import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Só para os testes de estilo: lê os blocos de tokens.css como mapa de token para valor, com os `var()` resolvidos. */
const CSS = readFileSync(join(__dirname, "tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

function blocos(seletor: string): Record<string, string>[] {
  return [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => m[1].trim() === seletor)
    .map((m) => Object.fromEntries([...m[2].matchAll(/(--[\w-]+|color-scheme)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()])));
}

const [escuro, ...invariantes] = blocos(":root");
const [claroSite] = blocos('html:has([data-superficie="site"])');
const [claroAnfitriao] = blocos('html:has([data-superficie="anfitriao"])');
const fixos = Object.assign({}, ...invariantes) as Record<string, string>;

export const BLOCOS = { escuro, claroSite, claroAnfitriao };
export const TEMAS = { escuro: { ...escuro, ...fixos }, claro: { ...escuro, ...claroSite, ...fixos } } as Record<"escuro" | "claro", Record<string, string>>;

export function valor(tema: keyof typeof TEMAS, token: string): string {
  const bruto = TEMAS[tema][token];
  const outro = bruto?.match(/^var\((--[\w-]+)\)$/)?.[1];
  if (outro) return valor(tema, outro);
  if (!bruto) throw new Error(`${token} não existe no tema ${tema}`);
  return bruto;
}
