/** Placa de mesa e convite A5: um desenho só, em canvas, para a prévia da tela ser igual ao arquivo impresso. */
import { pelucia } from "@/components/revela/pelucia";
import type { Wrap } from "@/domain/options";
import { QR_QUIET, qrTracado } from "./qr-desenho";
import { camadaDoSimbolo, fileSlug } from "./qr-export";

/** A5 a 300 pontos por polegada. */
export const PLACA_L = 1748;
export const PLACA_A = 2480;
export const FRASE_MAX = 60;
export const TEXTO_MAX = 140;

export const CORES = ["azul", "laranja", "branca", "preta"] as const;
export type CorDaPlaca = (typeof CORES)[number];
export const COR_NOME: Record<CorDaPlaca, string> = { azul: "Azul", laranja: "Laranja", branca: "Branca", preta: "Preta" };
const TOKENS: Record<CorDaPlaca, { fundo: string; tinta: string }> = {
  azul: { fundo: "--guardado", tinta: "--sobre-fase" },
  laranja: { fundo: "--revelado", tinta: "--sobre-fase" },
  branca: { fundo: "--white-1", tinta: "--sobre-fase" },
  preta: { fundo: "--sobre-fase", tinta: "--white-1" },
};

export interface TextoDaPlaca { frase: string; texto: string; cor: CorDaPlaca }
export interface DadosDaPlaca extends TextoDaPlaca {
  nome: string;
  mesa?: string;
  /** Endereço curto e código, para quem não consegue ler o QR. */
  rodape: string;
  wrap: Wrap;
  qr: boolean[][];
}

const imagens = new Map<string, Promise<HTMLImageElement>>();
function imagem(src: string): Promise<HTMLImageElement> {
  const pronta = imagens.get(src);
  if (pronta) return pronta;
  const img = new Image();
  img.src = src;
  const p = img.decode().then(() => img);
  imagens.set(src, p);
  p.catch(() => imagens.delete(src));
  return p;
}

/** Quebra em linhas que cabem em `largura`. A quebra que a pessoa digitou vale. */
export function quebrar(texto: string, largura: number, medir: (t: string) => number): string[] {
  return texto.split("\n").flatMap((paragrafo) => {
    const linhas: string[] = [];
    let atual = "";
    for (const palavra of paragrafo.trim().split(/\s+/)) {
      const junto = atual ? `${atual} ${palavra}` : palavra;
      if (!atual || medir(junto) <= largura) atual = junto;
      else { linhas.push(atual); atual = palavra; }
    }
    return [...linhas, atual];
  });
}

/** Maior letra em que o texto cabe na caixa. */
export function ajustar(texto: string, largura: number, altura: number, max: number, min: number, entrelinha: number, medir: (t: string, tamanho: number) => number) {
  for (let tamanho = max; ; tamanho -= 4) {
    const linhas = quebrar(texto, largura, (t) => medir(t, tamanho));
    const cabe = linhas.length * tamanho * entrelinha <= altura && linhas.every((l) => medir(l, tamanho) <= largura);
    if (cabe || tamanho <= min) return { tamanho, linhas };
  }
}

/** Cada família da lista em separado: a que falhar não derruba as outras. */
const letras = (peso: string, lista: string, texto: string) => Promise.allSettled(lista.split(",").map((f) => document.fonts?.load(`${peso} 60px ${f.trim()}`, texto)));

export async function desenharPlaca(canvas: HTMLCanvasElement, d: DadosDaPlaca, vale: () => boolean = () => true): Promise<void> {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");
  const raiz = getComputedStyle(document.documentElement);
  const token = (n: string) => raiz.getPropertyValue(n).trim();
  const titulo = token("--font-display"), corrida = token("--font-sans");
  const [camera, simbolo] = await Promise.all([
    imagem(pelucia(d.wrap)),
    imagem(`data:image/svg+xml;utf8,${encodeURIComponent(camadaDoSimbolo(d.qr.length))}`),
    letras("400", titulo, `${d.frase}revela`),
    letras("700", corrida, `${d.texto}${d.nome}${d.rodape}`),
  ]);
  if (!vale()) return; // já há um texto mais novo a caminho
  const cor = { fundo: token(TOKENS[d.cor].fundo), tinta: token(TOKENS[d.cor].tinta) };
  const M = 130, util = PLACA_L - 2 * M;
  ctx.setTransform(canvas.width / PLACA_L, 0, 0, canvas.height / PLACA_A, 0, 0);
  ctx.fillStyle = cor.fundo;
  ctx.fillRect(0, 0, PLACA_L, PLACA_A);
  ctx.textBaseline = "alphabetic";

  const medir = (peso: string, familia: string) => (t: string, tamanho: number) => { ctx.font = `${peso} ${tamanho}px ${familia}`; return ctx.measureText(t).width; };
  const escrever = (linhas: string[], tamanho: number, entrelinha: number, x: number, y: number) => linhas.forEach((l, i) => ctx.fillText(l, x, y + tamanho * (0.86 + i * entrelinha)));

  // instrução, contada a partir do pé
  ctx.fillStyle = cor.tinta;
  const pe = PLACA_A - M;
  const t = ajustar(d.texto, util, 330, 74, 44, 1.32, medir("700", corrida));
  const topoTexto = pe - 170 - t.linhas.length * t.tamanho * 1.32;
  ctx.font = `700 ${t.tamanho}px ${corrida}`;
  escrever(t.linhas, t.tamanho, 1.32, M, topoTexto);
  const lado = 900, topoQr = topoTexto - 70 - lado;

  // frase, no alto
  const f = ajustar(d.frase, util, topoQr - M - 50, 300, 84, 1.06, medir("400", titulo));
  ctx.font = `400 ${f.tamanho}px ${titulo}`;
  escrever(f.linhas, f.tamanho, 1.06, M, M);

  // QR num bloco branco, com a câmera do evento ao lado
  const larguraCamera = 660, alturaCamera = larguraCamera * (camera.naturalHeight / camera.naturalWidth);
  ctx.drawImage(camera, PLACA_L - larguraCamera - 20, topoQr + lado - alturaCamera + 30, larguraCamera, alturaCamera);
  ctx.fillStyle = token("--white-1");
  ctx.beginPath();
  ctx.roundRect(M, topoQr, lado, lado, 64);
  ctx.fill();
  if (d.cor === "branca") { ctx.strokeStyle = cor.tinta; ctx.lineWidth = 8; ctx.stroke(); }
  ctx.save();
  ctx.translate(M + 14, topoQr + 14);
  ctx.scale((lado - 28) / (d.qr.length + 2 * QR_QUIET), (lado - 28) / (d.qr.length + 2 * QR_QUIET));
  ctx.fillStyle = token("--sobre-fase");
  ctx.fill(new Path2D(qrTracado(d.qr)));
  ctx.drawImage(simbolo, 0, 0, d.qr.length + 2 * QR_QUIET, d.qr.length + 2 * QR_QUIET);
  ctx.restore();

  // pé: marca, festa e o caminho para quem não lê o QR
  ctx.fillStyle = cor.tinta;
  ctx.font = `400 62px ${titulo}`;
  ctx.fillText("revela", M, pe - 50);
  const larguraMarca = ctx.measureText("revela").width;
  let nome = [d.nome, d.mesa].filter(Boolean).join(", ");
  ctx.font = `700 44px ${corrida}`;
  const vaga = util - larguraMarca - 60;
  if (ctx.measureText(nome).width > vaga) {
    while (nome && ctx.measureText(`${nome}…`).width > vaga) nome = nome.slice(0, -1);
    nome = `${nome.trimEnd()}…`;
  }
  ctx.textAlign = "right";
  ctx.fillText(nome, PLACA_L - M, pe - 50);
  ctx.textAlign = "left";
  ctx.font = `500 38px ${corrida}`;
  ctx.fillText(d.rodape, M, pe + 16);
}

export async function placaBlob(d: DadosDaPlaca): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = PLACA_L;
  canvas.height = PLACA_A;
  await desenharPlaca(canvas, d);
  return new Promise((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error("png vazio"))), "image/png"));
}

export const placaArquivo = (tipo: "placa" | "convite", nome: string, mesa?: string) => `${tipo}-${fileSlug(nome)}${mesa ? `-${fileSlug(mesa)}` : ""}.png`;

/* O texto escolhido fica neste aparelho: é arte para imprimir, não dado do evento. */
const chave = (tipo: string, evento: string) => `revela:${tipo}:${evento}`;
export function lerPlaca(tipo: string, evento: string): Partial<TextoDaPlaca> {
  try {
    const v = JSON.parse(localStorage.getItem(chave(tipo, evento)) ?? "{}") as Partial<Record<keyof TextoDaPlaca, unknown>>;
    return {
      ...(typeof v.frase === "string" ? { frase: v.frase.slice(0, FRASE_MAX) } : {}),
      ...(typeof v.texto === "string" ? { texto: v.texto.slice(0, TEXTO_MAX) } : {}),
      ...(CORES.includes(v.cor as CorDaPlaca) ? { cor: v.cor as CorDaPlaca } : {}),
    };
  } catch { return {}; }
}
export function guardarPlaca(tipo: string, evento: string, t: TextoDaPlaca): void {
  try { localStorage.setItem(chave(tipo, evento), JSON.stringify(t)); } catch { /* sem armazenamento: vale só nesta visita */ }
}
