// @vitest-environment node
import jsQR from "jsqr";
import sharp, { type Sharp } from "sharp";
import { describe, expect, it } from "vitest";
import { inviteUrl } from "./links";
import { QR_TINTA, qrFileName, qrMatrix, qrSvg } from "./qr-export";
import { QR_QUIET, vaoDoSimbolo } from "./qr-desenho";

/** QR com o símbolo no centro: tem de ler impresso, na tela, em cinza e fora de foco. */

const CURTO = inviteUrl("https://fotosdocasamento.online", "ABCD2345");
const LONGO = inviteUrl("https://fotosdocasamento.online", "ABCD2345", "Mesa da família da noiva 03");

type Etapa = (s: Sharp) => Sharp;

async function ler(texto: string, lado: number, etapa: Etapa = (s) => s) {
  const base = await sharp(Buffer.from(qrSvg(texto, { simbolo: true })), { density: 300 }).resize(lado, lado).png().toBuffer();
  const { data, info } = await sharp(await etapa(sharp(base)).png().toBuffer()).toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
}

describe("QR com o símbolo", () => {
  it("tinta sobre branco, margem de 4 módulos e símbolo num quadro que o nível H recupera", () => {
    const svg = qrSvg(CURTO, { simbolo: true });
    const n = qrMatrix(CURTO).length, vao = vaoDoSimbolo(n);
    expect(QR_TINTA).toBe("#0B0C0F");
    expect(QR_QUIET).toBe(4);
    expect(svg).toContain(`viewBox="0 0 ${n + 8} ${n + 8}"`);
    expect(svg).toContain(`<path fill="${QR_TINTA}"`);
    expect(vao % 2).toBe(1);
    expect(vao ** 2 / n ** 2).toBeLessThan(0.07);
    // o quadro do símbolo não encosta nos três quadrados de canto (7 módulos mais 1 de folga)
    expect((n - vao) / 2).toBeGreaterThan(8);
  });

  it.each([116, 148, 232, 600, 2048])("lê a %d px", async (lado) => {
    expect(await ler(CURTO, lado)).toBe(CURTO);
  });

  it("lê o link com nome de mesa, em tamanho de tela e de impressão", async () => {
    expect(await ler(LONGO, 232)).toBe(LONGO);
    expect(await ler(LONGO, 2048)).toBe(LONGO);
  });

  it.each<[string, Etapa]>([
    ["em cinza", (s) => s.grayscale()],
    ["fora de foco", (s) => s.blur(3)],
    ["em cinza e fora de foco", (s) => s.grayscale().blur(3)],
    ["com pouco contraste", (s) => s.linear(0.45, 90)],
    ["torto", (s) => s.rotate(17, { background: "#ffffff" })],
  ])("lê %s", async (_nome, etapa) => {
    expect(await ler(CURTO, 600, etapa)).toBe(CURTO);
  });

  it("o arquivo com símbolo tem nome próprio", () => {
    expect(qrFileName("Ana & Rui", "png-simbolo")).toBe("qr-ana-e-rui-revela.png");
  });
});
