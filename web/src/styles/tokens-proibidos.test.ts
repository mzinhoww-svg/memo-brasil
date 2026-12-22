import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/** O que a marca nova tira do app. O número por arquivo só diminui: ao limpar, baixe aqui; na fase 7 a lista fica só com o permitido. */
const PROIBIDOS = {
  "--revela": /--(?:on-)?revela(?:-text|-soft)?(?![\w-])/g,
  "--k-": /--k-/g,
  "--champanhe": /--champanhe/g,
  "degradê": /(?:linear|radial|conic)-gradient\(/g,
  "grão": /(?:^|[\s,}])\.(?:rv-)?grain(?=[\s,{:])|className="[^"]*\bgrain\b/gm, // a camada sobre a tela; o grão do filme na foto continua
  "vidro": /backdrop-filter|backdropFilter/g,
  "caixa alta": /text-transform:\s*uppercase|textTransform:\s*"uppercase"/g,
};
const RESTAM: Record<string, Partial<Record<keyof typeof PROIBIDOS, number>>> = {
  "app/globals.css": { "--champanhe": 1 },
  "styles/master-base.css": { "caixa alta": 1 },
  "styles/master-mongarde.css": { "degradê": 2, "vidro": 4, "caixa alta": 2 },
  "styles/master-responsivo.css": { "degradê": 4 },
  "styles/painel-frame.css": { "degradê": 2 }, // máscara das bordas da barra que rola
  "styles/revela-motion.css": { "degradê": 1 },
  "styles/revela.css": { "caixa alta": 1 }, // o código do convite é digitado em maiúsculas
  "styles/revela2.css": { "--champanhe": 3, "degradê": 3, "caixa alta": 2 }, // texto sobre o vídeo; letra impressa na câmera; etiqueta do Master
  "styles/tokens.css": { "--revela": 8, "--champanhe": 5 },
};

const SRC = join(__dirname, "..");
function contar(): typeof RESTAM {
  const arquivos = readdirSync(SRC, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.(css|tsx?)$/.test(f.name) && !/\.test\.tsx?$/.test(f.name) && f.name !== "ler-tokens.ts")
    .map((f) => join(f.parentPath, f.name));
  return Object.fromEntries(arquivos.map((a) => {
    const fonte = readFileSync(a, "utf8");
    const contas = Object.entries(PROIBIDOS).map(([nome, padrao]) => [nome, fonte.match(padrao)?.length ?? 0]).filter(([, n]) => n);
    return [relative(SRC, a), Object.fromEntries(contas)] as const;
  }).filter(([, c]) => Object.keys(c).length));
}

describe("tokens proibidos", () => {
  it("nenhum arquivo passa do que restava, e a lista acompanha cada limpeza", () => {
    expect(contar()).toEqual(RESTAM);
  });
});
