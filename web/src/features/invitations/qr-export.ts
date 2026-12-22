import QRCode from "qrcode";
import { DISCO_DIREITO, DISCO_ESQUERDO, QUADRO_DIREITO } from "@/components/revela/Simbolo";
import { QR_QUIET, qrTracado, vaoDoSimbolo } from "./qr-desenho";

export { QR_QUIET };
/** Tinta dos impressos (espelha --on-paper). */
export const QR_TINTA = "#0B0C0F";
/** Lado do PNG exportado, em pixels. */
export const QR_PNG_SIZE = 2048;
/** Correção de erro H (~30%): a única que aguenta o símbolo no centro. Vale para todos, assim a prévia e os arquivos têm a mesma matriz. */
const LEVEL = "H" as const;

/** `png-simbolo` leva o símbolo do Revela no centro; os outros são o QR puro, para a arte de quem baixa. */
export type QrKind = "svg" | "png" | "png-transparente" | "png-simbolo";

/** Matriz do QR; `true` = módulo escuro. Desenhado como vetor, nunca como imagem. */
export function qrMatrix(text: string): boolean[][] {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: LEVEL });
  return Array.from({ length: modules.size }, (_, r) => Array.from({ length: modules.size }, (_, c) => Boolean(modules.get(r, c))));
}

const SIMBOLO = `<rect width="64" height="64" rx="15" fill="#00A4D1"/><path d="${QUADRO_DIREITO}" fill="#FF5B2E"/><path d="${DISCO_ESQUERDO}" fill="#FF5B2E"/><path d="${DISCO_DIREITO}" fill="#00A4D1"/>`
  + `<rect x="43" y="8" width="13" height="8" rx="2.5" fill="#FFFFFF"/><circle cx="32" cy="36" r="8" fill="${QR_TINTA}"/><circle cx="29" cy="33" r="2.4" fill="#FFFFFF"/>`;

/** Quadro branco com o símbolo dentro, um módulo de folga em volta, em unidades de módulo. */
function simboloNoCentro(modulos: number): string {
  const vao = vaoDoSimbolo(modulos), canto = (modulos + 2 * QR_QUIET - vao) / 2;
  return `<rect x="${canto}" y="${canto}" width="${vao}" height="${vao}" fill="#FFFFFF"/><g transform="translate(${canto + 1} ${canto + 1}) scale(${(vao - 2) / 64})" shape-rendering="auto">${SIMBOLO}</g>`;
}

/** SVG do QR em tinta, com a margem de silêncio dentro do `viewBox`. Puro por padrão: sem fundo, símbolo nem texto. */
export function qrSvg(text: string, { simbolo = false } = {}): string {
  const m = qrMatrix(text);
  const total = m.length + 2 * QR_QUIET;
  const fundo = simbolo ? `<rect width="${total}" height="${total}" fill="#FFFFFF"/>` : "";
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${total * 10}" height="${total * 10}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">${fundo}<path fill="${QR_TINTA}" d="${qrTracado(m)}"/>${simbolo ? simboloNoCentro(m.length) : ""}</svg>\n`;
}

const TINTA_RGBA = [...[1, 3, 5].map((i) => parseInt(QR_TINTA.slice(i, i + 2), 16)), 255];

export interface QrRaster { width: number; height: number; data: Uint8ClampedArray }

/**
 * Pixels RGBA do QR: tinta sobre branco opaco ou sobre transparente. Cada módulo ocupa um retângulo de pixels inteiros
 * (bordas arredondadas, sem suavização), então a imagem fica nítida mesmo quando 2048 não divide o total de módulos.
 */
export function qrRaster(text: string, opts: { transparent?: boolean; size?: number } = {}): QrRaster {
  const size = opts.size ?? QR_PNG_SIZE;
  const m = qrMatrix(text);
  const total = m.length + 2 * QR_QUIET;
  const data = new Uint8ClampedArray(size * size * 4);
  if (!opts.transparent) data.fill(255);
  const edge = (i: number) => Math.round((i * size) / total);
  m.forEach((row, r) => {
    const y0 = edge(r + QR_QUIET), y1 = edge(r + QR_QUIET + 1);
    row.forEach((on, c) => {
      if (!on) return;
      const x0 = edge(c + QR_QUIET), x1 = edge(c + QR_QUIET + 1);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * size + x) * 4; data.set(TINTA_RGBA, i); }
    });
  });
  return { width: size, height: size, data };
}

/** Parte do nome de arquivo: sem acento, espaço ou caractere de caminho. */
export function fileSlug(text: string): string {
  const s = text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " e ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
  return s || "evento";
}

/** "qr-ana-e-rui.svg" ou, por mesa, "qr-ana-e-rui-mesa-03.svg". */
export function qrFileName(title: string, kind: QrKind, table?: string): string {
  const ext = kind === "svg" ? "svg" : "png";
  const suffix = kind === "png-transparente" ? "-transparente" : kind === "png-simbolo" ? "-revela" : "";
  return `qr-${fileSlug(title)}${table ? `-${fileSlug(table)}` : ""}${suffix}.${ext}`;
}

async function canvasPng(r: QrRaster, porCima?: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = r.width;
  canvas.height = r.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");
  ctx.putImageData(new ImageData(new Uint8ClampedArray(r.data), r.width, r.height), 0, 0);
  if (porCima) {
    const img = new Image();
    img.src = `data:image/svg+xml;utf8,${encodeURIComponent(porCima)}`;
    await img.decode();
    ctx.drawImage(img, 0, 0, r.width, r.height);
  }
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("png vazio"))), "image/png"));
}

/** Só o símbolo, na posição em que entra no QR de `n` módulos. */
export function camadaDoSimbolo(n: number): string {
  const total = n + 2 * QR_QUIET;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${QR_PNG_SIZE}" height="${QR_PNG_SIZE}" viewBox="0 0 ${total} ${total}">${simboloNoCentro(n)}</svg>`;
}

export async function qrBlob(text: string, kind: QrKind): Promise<Blob> {
  if (kind === "svg") return new Blob([qrSvg(text)], { type: "image/svg+xml" });
  return canvasPng(qrRaster(text, { transparent: kind === "png-transparente" }), kind === "png-simbolo" ? camadaDoSimbolo(qrMatrix(text).length) : undefined);
}

const isIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);

/** Entrega o arquivo: no iOS, folha de compartilhar de arquivo (Salvar em Arquivos); nos demais, `<a download>`. */
export async function saveBlob(blob: Blob, name: string): Promise<void> {
  if (isIos() && typeof navigator.canShare === "function") {
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function downloadQr(text: string, kind: QrKind, title: string, table?: string): Promise<void> {
  await saveBlob(await qrBlob(text, kind), qrFileName(title, kind, table));
}
