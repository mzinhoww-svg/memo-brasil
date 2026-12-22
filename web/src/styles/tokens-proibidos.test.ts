import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/** O que a marca nova tira do app. O número por arquivo só diminui: ao limpar, baixe aqui; na fase 7 a lista fica só com o permitido. */
const PROIBIDOS = {
  "--revela": /--(?:on-)?revela(?:-text|-soft)?(?![\w-])/g,
  "--k-": /--k-/g,
  "--champanhe": /--champanhe/g,
  "degradê": /(?:linear|radial|conic)-gradient\(/g,
};
const RESTAM: Record<string, Partial<Record<keyof typeof PROIBIDOS, number>>> = {
  "app/globals.css": { "--champanhe": 1 },
  "revela/convidado/CvVoce.tsx": { "--champanhe": 1 },
  "revela/convidado/convidado.css": { "degradê": 2 },
  "revela/screens/ApoioOffline.tsx": { "--k-": 1 },
  "revela/screens/CadastroPerfil.tsx": { "--k-": 1 },
  "revela/screens/CameraFrame.tsx": { "--k-": 1 },
  "revela/screens/ConvidadoEditar.tsx": { "--k-": 1 },
  "revela/screens/ConvidadoEntrar.tsx": { "--k-": 1 },
  "revela/screens/FeedEmail.tsx": { "--k-": 3 },
  "revela/screens/FeedReacoes.tsx": { "--k-": 1 },
  "revela/screens/PainelExcluir.tsx": { "--k-": 1 },
  "revela/screens/QRConvite.tsx": { "--k-": 1 },
  "revela/screens/ReveladosFoto.tsx": { "--k-": 1 },
  "styles/carousel.css": { "--k-": 1 },
  "styles/landing.css": { "--champanhe": 2, "degradê": 2 },
  "styles/master-mongarde.css": { "degradê": 2 },
  "styles/master-responsivo.css": { "degradê": 4 },
  "styles/painel-frame.css": { "degradê": 2 },
  "styles/revela-motion.css": { "degradê": 2 },
  "styles/revela.css": { "--champanhe": 1, "degradê": 13 },
  "styles/revela2.css": { "--k-": 93, "--champanhe": 3, "degradê": 25 },
  "styles/smart-album.css": { "--champanhe": 4, "degradê": 1 },
  "styles/tokens.css": { "--revela": 8, "--k-": 68, "--champanhe": 5 },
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
