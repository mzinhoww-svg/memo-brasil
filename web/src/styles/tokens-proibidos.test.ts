import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/** O que a marca nova tirou do app. Nome antigo e grão não têm exceção; o resto só onde está escrito, com o motivo. */
const NUNCA = {
  "--revela*": /--(?:on-)?revela(?:-text|-soft)?(?![\w-])/g,
  "--k-*": /--k-/g,
  "--champanhe": /--(?:color-)?champanhe/g,
  "letra antiga": /gloock|schibsted/gi,
  "grão": /(?:^|[\s,}])\.(?:rv-)?grain(?=[\s,{:])|className="[^"]*\bgrain\b/gm, // a camada sobre a tela; o grão do filme na foto continua
};
const SO_NA_LISTA = {
  "degradê": /(?:linear|radial|conic)-gradient\(/g,
  "vidro": /backdrop-filter|backdropFilter/g,
  "caixa alta": /text-transform:\s*uppercase|textTransform:\s*"uppercase"/g,
};
/** O Master mantém o estilo próprio (especificação, seção 6): `master-*.css` e as classes `.m*` de revela2.css. */
const PERMITIDO: Record<string, Partial<Record<keyof typeof SO_NA_LISTA, number>>> = {
  "styles/master-base.css": { "caixa alta": 1 },
  "styles/master-mongarde.css": { "degradê": 2, "vidro": 4, "caixa alta": 2 },
  "styles/master-responsivo.css": { "degradê": 4 },
  "styles/painel-frame.css": { "degradê": 2 }, // máscara das bordas da barra que rola
  "styles/revela-motion.css": { "degradê": 1 }, // vinheta do filme na prévia da câmera: efeito na foto
  "styles/revela.css": { "caixa alta": 1 }, // o código do convite é digitado em maiúsculas
  "styles/revela2.css": { "degradê": 1, "caixa alta": 2 }, // esqueleto e etiqueta do Master; letra impressa na câmera
};

const SRC = join(__dirname, "..");
function contar(padroes: Record<string, RegExp>): Record<string, Record<string, number>> {
  const arquivos = readdirSync(SRC, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.(css|tsx?)$/.test(f.name) && !/\.test\.tsx?$/.test(f.name) && f.name !== "ler-tokens.ts")
    .map((f) => join(f.parentPath, f.name));
  return Object.fromEntries(arquivos.map((a) => {
    const fonte = readFileSync(a, "utf8");
    const contas = Object.entries(padroes).map(([nome, padrao]) => [nome, fonte.match(padrao)?.length ?? 0]).filter(([, n]) => n);
    return [relative(SRC, a), Object.fromEntries(contas)] as const;
  }).filter(([, c]) => Object.keys(c).length));
}

describe("tokens proibidos", () => {
  it("nome e camada da marca antiga não voltam", () => {
    expect(contar(NUNCA)).toEqual({});
  });
  it("degradê, vidro e caixa alta só onde a lista permite", () => {
    expect(contar(SO_NA_LISTA)).toEqual(PERMITIDO);
  });
});
