// Prévias de link (WhatsApp, iMessage, redes): monta a arte em HTML, com a letra e as cores da marca, e fotografa.
// Saída: web/public/og/revela-turma.jpg (1200 × 630) e revela-turma-quadrada.jpg (600 × 600). Sem preço: a imagem fica guardada em conversas antigas.
// Mudou a arte? Troque o nome dos arquivos aqui, em src/features/share/previews.ts e deixe os antigos em public/og.
// Uso: node scripts/gen-previas.mjs   (PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH aponta um Chromium já instalado)
import { readFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const dado = async (p, tipo) => `data:${tipo};base64,${(await readFile(join(web, p))).toString("base64")}`;
const DELA = await dado("node_modules/@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2", "font/woff2");
const boneco = (n) => dado(`public/revela/turma/${n}.webp`, "image/webp");
const simbolo = await dado("public/revela/logos/revela-simbolo-sobre-cor.svg", "image/svg+xml");
const [festa, guardada, casamento, noite, aniversario] = await Promise.all(["revelada", "guardada", "landing-casamento", "landing-noite", "landing-aniversario"].map(boneco));

const [AZUL, LARANJA, TINTA] = ["#00A4D1", "#FF5B2E", "#0B0C0F"];
const base = `@font-face{font-family:Dela;src:url(${DELA})}*{box-sizing:border-box;margin:0}
body{position:relative;overflow:hidden;background:linear-gradient(90deg,${AZUL} 50%,${LARANJA} 50%);color:${TINTA};font-family:Dela;text-align:center}
.marca{display:flex;align-items:center;justify-content:center;gap:.36em;letter-spacing:-.02em;line-height:1}.marca img{height:1.36em}
.b{position:absolute;filter:drop-shadow(0 14px 10px #0B0C0F40)}h1{font-weight:400;letter-spacing:-.02em}`;
const b = (src, largura, x, y, giro = 0) => `<img class="b" src="${src}" style="width:${largura}px;left:${x - largura / 2}px;bottom:${y}px;transform:rotate(${giro}deg)">`;

const artes = [
  {
    arquivo: "revela-turma.jpg", w: 1200, h: 630,
    css: ".marca{font-size:46px;padding-top:26px}h1{font-size:74px;line-height:1.18;margin-top:8px}",
    // quem está no azul é laranja e vice-versa, como na lente do símbolo
    corpo: `<div class="marca"><img src="${simbolo}">revela</div><h1>Todo mundo fotografa.<br>Ninguém espia.</h1>
      ${b(noite, 268, 132, 18, -5)}${b(aniversario, 268, 1068, 18, 5)}${b(festa, 330, 372, 4, -2)}${b(guardada, 330, 838, 4, 2)}${b(casamento, 290, 605, 0)}`,
  },
  {
    arquivo: "revela-turma-quadrada.jpg", w: 600, h: 600,
    css: ".marca{font-size:96px;padding-top:58px;gap:.2em}.marca img{height:1.2em}",
    corpo: `<div class="marca"><img src="${simbolo}">revela</div>${b(festa, 330, 160, 34, -4)}${b(guardada, 330, 446, 34, 4)}`,
  },
];

await mkdir(join(web, "public", "og"), { recursive: true });
const navegador = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
for (const a of artes) {
  const p = await navegador.newPage({ viewport: { width: a.w, height: a.h }, deviceScaleFactor: 1 });
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>${base}body{width:${a.w}px;height:${a.h}px}${a.css}</style>${a.corpo}`);
  await p.evaluate(async () => { await document.fonts.load("40px Dela"); await Promise.all([...document.images].map((i) => i.decode())); });
  const r = await sharp(await p.screenshot()).jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(join(web, "public", "og", a.arquivo));
  console.log(a.arquivo, `${r.width} × ${r.height}`, `${Math.round(r.size / 1024)} KB`);
  await p.close();
}
await navegador.close();
