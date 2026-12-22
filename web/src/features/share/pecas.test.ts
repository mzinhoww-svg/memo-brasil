// @vitest-environment node
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { DISCO_DIREITO, DISCO_ESQUERDO, QUADRO_DIREITO } from "@/components/revela/Simbolo";
import { SQUARE_IMAGE, WIDE_IMAGE } from "./previews";

/** Peças da marca que saem do app: ícones, prévias de link e imagens da câmera. */

const PUBLIC = join(process.cwd(), "public");
const FONTE = join(process.cwd(), "src");
const arquivo = (url: string) => join(PUBLIC, url);

function* arquivos(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) yield* arquivos(join(dir, e.name));
    else yield join(dir, e.name);
  }
}
const codigo = [...arquivos(FONTE)].filter((f) => /\.(tsx?|css)$/.test(f) && !f.includes(".test.")).map((f) => [f, readFileSync(f, "utf8")] as const);

describe("prévias de link", () => {
  it.each([WIDE_IMAGE, SQUARE_IMAGE])("$url existe no tamanho declarado e pesa menos de 300 KB", async ({ url, width, height }) => {
    const m = await sharp(arquivo(url)).metadata();
    expect([m.width, m.height]).toEqual([width, height]);
    expect(statSync(arquivo(url)).size).toBeLessThan(300 * 1024);
  });
  it("as imagens de links já enviados continuam no ar", () => {
    for (const url of ["opengraph-image.jpg", "og/revela-quadrado.jpg", "pwa/icon-192.png", "pwa/icon-512.png", "pwa/icon-maskable-512.png", "pwa/apple-touch-icon.png", "revela/logos/revela-mark.svg"]) expect(existsSync(arquivo(url)), url).toBe(true);
  });
});

describe("ícones do app", () => {
  it("o manifesto mantém id, começo e nome, em tinta, e os ícones têm o tamanho declarado", async () => {
    const m = manifest();
    expect(m).toMatchObject({ id: "/", start_url: "/", name: "Revela", short_name: "Revela", theme_color: "#0B0C0F", background_color: "#0B0C0F" });
    for (const i of m.icons!) {
      const { width, height } = await sharp(arquivo(i.src)).metadata();
      expect(`${width}x${height}`, i.src).toBe(i.sizes);
    }
  });
  it("o mascarável é opaco até a borda e guarda flash e lente na zona segura (círculo de 80%)", async () => {
    const { data, info } = await sharp(arquivo("/pwa/revela-maskable-512.png")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const L = info.width, centro = L / 2, raio = L * 0.4;
    let fora = 0;
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const i = (y * L + x) * 4;
      expect(data[i + 3] === 255 || `transparente em ${x},${y}`).toBe(true);
      const branco = Math.min(data[i], data[i + 1], data[i + 2]) > 240, tinta = Math.max(data[i], data[i + 1], data[i + 2]) < 30;
      if ((branco || tinta) && Math.hypot(x + 0.5 - centro, y + 0.5 - centro) > raio) fora++;
    }
    expect(fora).toBe(0);
  }, 30_000);
  it("o ícone da Apple não tem transparência", async () => {
    expect((await sharp(arquivo("/pwa/revela-apple-180.png")).metadata()).hasAlpha).toBe(false);
  });
  it("o favicon traz 16, 32 e 48 px", () => {
    const ico = readFileSync(join(FONTE, "app/favicon.ico"));
    expect([0, 1, 2].map((k) => ico.readUInt8(6 + 16 * k))).toEqual([16, 32, 48]);
  });
  it("o SVG do símbolo tem o mesmo desenho do componente", () => {
    const svg = readFileSync(arquivo("/revela/logos/revela-simbolo.svg"), "utf8");
    for (const d of [QUADRO_DIREITO, DISCO_ESQUERDO, DISCO_DIREITO]) expect(svg).toContain(d);
  });
});

describe("imagens da marca anterior", () => {
  const ANTIGAS = /\/revela\/3d\/cam-|\/revela\/ref\/(?:cam|label)-|\/revela\/ref\/sc-camera|\/revela\/embalagens\/(?:wrap|label)-|\/revela\/exemplo\/sc-camera|revela-(?:app-icon|mark|wordmark|lockup)|\/pwa\/(?:icon-|apple-touch)|\/og\/revela-quadrado/;
  it("nenhuma tela aponta para elas", () => {
    expect(codigo.filter(([, t]) => ANTIGAS.test(t)).map(([f]) => f)).toEqual([]);
  });
  it("todo endereço de /revela escrito por extenso existe em public/", () => {
    const urls = new Set(codigo.flatMap(([, t]) => [...t.matchAll(/\/(?:revela|pwa|og)\/[\w./-]+\.(?:webp|avif|jpe?g|png|svg)/g)].map((m) => m[0])));
    expect([...urls].filter((u) => !existsSync(arquivo(u)))).toEqual([]);
    expect(urls.size).toBeGreaterThan(20);
  });
  it("todo arquivo de public/revela é citado por alguma tela", () => {
    const FORA_DAS_TELAS = [
      "/revela/logos/revela-mark.svg", // logo que os buscadores já leram no JSON-LD
      "/revela/logos/revela-simbolo-sobre-cor.svg", // scripts/gen-previas.mjs
      "/revela/ref/sc-brinde-natural.jpg", // scripts/film-before-after.mjs
    ];
/** Pedidas pela versão anterior, que fica aberta em alguns aparelhos na troca (pecas.md): saem 90 dias depois da publicação. */
const VERSAO_ANTERIOR = /^\/revela\/(?:3d\/cam-|embalagens\/(?:wrap|label)-|3d\/(?:camera|obj)-|embalagens\/capa-|ref\/camera-|fx\/|video\/|logos\/revela-(?:app-icon|lockup-dark|mark-light|wordmark-(?:ink|paper))\.svg|ref\/(?:(?:cam|label)-(?:festa|casamento|aniversario|noite)|sc-camera|body-casamento|fx-grain)\.)/;
    const padroes = [...new Set(codigo.flatMap(([, t]) => [...t.matchAll(/\/revela\/(?:[\w./-]|\$\{[^}]*\})+/g)].map((m) => m[0])))]
      .map((u) => new RegExp(`^${u.split(/\$\{[^}]*\}/).map((p) => p.replace(/[.]/g, "\\.")).join("[\\w-]+")}${/\.\w+$/.test(u) ? "" : "[\\w.-]*"}$`)); // sem extensão: começo do nome, completado em outra linha
    const soltos = [...arquivos(join(PUBLIC, "revela"))].map((f) => f.slice(PUBLIC.length)).filter((u) => !FORA_DAS_TELAS.includes(u) && !VERSAO_ANTERIOR.test(u) && !padroes.some((p) => p.test(u)));
    expect(soltos).toEqual([]);
  });
});
