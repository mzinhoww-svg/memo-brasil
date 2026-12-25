import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { BARRA, BARRA_ESCURA } from "@/lib/barra-sistema";
import { SCREENS } from "@/revela/registry";
import { superficieDaTela } from "@/revela/superficie-da-tela";
import { valor } from "@/styles/ler-tokens";
import { TELAS } from "../../e2e/marca/telas";

const APP = __dirname;
/** Primeiro trecho da rota e a superfície que a especificação dá a ele (functional_spec.md, seção 2). */
const ESPERADA: Record<string, string> = {
  "": "site", precos: "site", oferta: "site", ajuda: "site", exemplo: "site", termos: "site", privacidade: "site", email: "site", blog: "site",
  criar: "anfitriao", entrar: "anfitriao", eventos: "anfitriao", painel: "anfitriao", conta: "anfitriao",
  e: "convidado", q: "convidado", c: "convidado",
};

function paginas(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? paginas(join(dir, f.name)) : f.name === "page.tsx" ? [join(dir, f.name)] : []));
}
/** A página e os layouts acima dela, até `src/app`. */
function cadeia(pagina: string): string[] {
  const arquivos = [pagina];
  for (let dir = dirname(pagina); ; dir = dirname(dir)) {
    if (existsSync(join(dir, "layout.tsx"))) arquivos.push(join(dir, "layout.tsx"));
    if (dir === APP) return arquivos.map((a) => readFileSync(a, "utf8"));
  }
}

describe("superfície", () => {
  it.each(paginas(APP).map((p) => relative(APP, p)).filter((p) => !/^(dev|master|offline)\//.test(p)))("%s herda uma só, a da especificação, e a barra do sistema dela", (pagina) => {
    const fontes = cadeia(join(APP, pagina));
    const segmento = pagina === "page.tsx" ? "" : pagina.split("/")[0];
    expect(fontes.flatMap((f) => [...f.matchAll(/<Superficie tipo="(\w+)"/g)].map((m) => m[1]))).toEqual([ESPERADA[segmento]]);
    expect(fontes.flatMap((f) => [...f.matchAll(/export const viewport = BARRA\.(\w+);/g)].map((m) => m[1]))).toEqual([ESPERADA[segmento]]);
  });

  it("a cor da barra é o fundo da tela em cada tema", () => {
    const [claro, escuro] = [valor("claro", "--bg"), valor("escuro", "--bg")];
    expect(BARRA_ESCURA.themeColor).toBe(escuro);
    expect(BARRA.convidado.themeColor).toBe(escuro);
    expect(BARRA.site.themeColor).toBe(claro);
    expect(BARRA.anfitriao.themeColor).toEqual([{ media: "(prefers-color-scheme: light)", color: claro }, { media: "(prefers-color-scheme: dark)", color: escuro }]);
  });

  it("as telas de /dev/revela usam a superfície da matriz dos testes visuais", () => {
    const daMatriz = TELAS.filter((t) => t.rota.startsWith("/dev/revela/") && !t.rota.includes("?")).map((t) => [t.id, t.superficie === "sistema" ? null : t.superficie]);
    expect(SCREENS.filter((s) => !s.master).map((s) => [s.html, superficieDaTela(s.html)])).toEqual(daMatriz);
    expect(SCREENS.filter((s) => s.master && superficieDaTela(s.html))).toEqual([]);
  });
});
