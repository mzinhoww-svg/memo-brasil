import { salesContactHref } from "@/lib/contact";
import type { Tier } from "../pricing";

export interface Faixa {
  id: string;
  /** Maior número de convidados; `null` = daí para cima. */
  ate: number | null;
  rotulo: string;
  preco: string;
  texto: string;
  acao: string;
  href: string;
  externo?: boolean;
  gratis?: boolean;
}

/** Linhas da calculadora: o catálogo público e, acima do maior plano, o contato de vendas. */
export function montarFaixas(tiers: Tier[]): Faixa[] {
  const linhas: Faixa[] = tiers.map((t) => ({
    id: t.code, ate: t.maxGuests, rotulo: t.label, preco: t.price, texto: t.note,
    acao: t.priceCents > 0 ? `Escolher ${t.label.toLowerCase()}` : "Criar evento grátis",
    gratis: t.priceCents === 0,
    href: t.priceCents > 0 ? `/criar?plano=${encodeURIComponent(t.code)}` : "/criar",
  }));
  linhas.sort((a, b) => (a.ate ?? Infinity) - (b.ate ?? Infinity));
  const maior = linhas.at(-1)?.ate;
  if (maior) linhas.push({ id: "sob-medida", ate: null, rotulo: `Mais de ${maior}`, preco: "Sob medida", texto: "Conte como é a festa e a gente responde com o preço no WhatsApp.", acao: "Falar no WhatsApp", href: salesContactHref(), externo: true });
  return linhas;
}

const MINIMO = 2;
/** O fim da régua (de 95 a 100) é o "mais de": o maior plano cabe até 95. */
const FIM_DOS_PLANOS = 95;
const limites = (faixas: Faixa[]) => faixas.flatMap((f) => (f.ate === null ? [] : [f.ate]));

/** Posição da régua (0 a 100) para número de convidados. Cada faixa ocupa o mesmo espaço; `null` = passou do maior plano. */
export function convidadosEm(faixas: Faixa[], pos: number): number | null {
  const l = limites(faixas), trecho = FIM_DOS_PLANOS / l.length;
  if (pos > FIM_DOS_PLANOS) return null;
  const i = Math.min(l.length - 1, Math.floor(pos / trecho)), de = i ? l[i - 1] : MINIMO;
  const n = de + (l[i] - de) * (pos / trecho - i);
  return Math.min(l.at(-1)!, n > 50 ? Math.round(n / 5) * 5 : Math.round(n));
}
export function posicaoDe(faixas: Faixa[], gente: number | null): number {
  const l = limites(faixas), trecho = FIM_DOS_PLANOS / l.length, i = gente === null ? -1 : l.findIndex((x) => gente <= x);
  if (gente === null || i < 0) return 100;
  const de = i ? l[i - 1] : MINIMO;
  return (i + (gente - de) / (l[i] - de)) * trecho;
}
export const faixaDe = (faixas: Faixa[], gente: number | null) => {
  const i = gente === null ? -1 : faixas.findIndex((f) => f.ate !== null && gente <= f.ate);
  return i < 0 ? faixas.length - 1 : i;
};
