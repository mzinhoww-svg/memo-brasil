#!/usr/bin/env node
/**
 * Compara dois preços, ofertas ou planos do Revela pelo dinheiro que sobra por evento criado, e diz se já dá para decidir.
 *   node scripts/preco.mjs comparar --a 500,30,28.30 --b 500,24,37.70     (eventos criados, vendas, líquido por venda em R$)
 *   node scripts/preco.mjs amostra --conversao 4 --melhora 30             (% de hoje, melhora que valeria a pena em %)
 * Líquido por venda = valor pago menos taxa da ValidaPay menos estorno. Método de ABurakk/paywall-expert (MIT); regra em docs/decisoes-de-preco.md.
 */
import { pathToFileURL } from "node:url";

export const MIN_VENDAS = 25;

/** Distribuição normal acumulada (Abramowitz e Stegun 7.1.26; erro menor que 1,5e-7). */
export function normal(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

export function comparar(a, b) {
  for (const g of [a, b]) {
    if (!(Number.isInteger(g.eventos) && g.eventos > 0 && Number.isInteger(g.vendas) && g.vendas >= 0 && g.vendas <= g.eventos && Number.isFinite(g.liquido))) throw new Error("cada lado precisa de eventos,vendas,líquido, com vendas entre 0 e eventos");
  }
  const lado = (g) => { const p = g.vendas / g.eventos; return { conversao: p, porEvento: p * g.liquido, variancia: (g.liquido ** 2 * p * (1 - p)) / g.eventos }; };
  const A = lado(a), B = lado(b), diferenca = B.porEvento - A.porEvento, erro = Math.sqrt(A.variancia + B.variancia);
  const faixa = [diferenca - 1.96 * erro, diferenca + 1.96 * erro];
  const decisao = Math.min(a.vendas, b.vendas) < MIN_VENDAS ? "ESPERAR: menos de 25 vendas em um dos lados"
    : faixa[0] > 0 ? "FICAR COM B: sobra mais por evento criado"
    : faixa[1] < 0 ? "FICAR COM A: B deixa menos por evento criado"
    : "ESPERAR: a diferença ainda pode ser acaso";
  return { a: A, b: B, diferenca, faixa, chanceB: erro ? normal(diferenca / erro) : null, decisao };
}

/** Eventos criados por lado para enxergar a melhora em 80% das vezes, com 95% de confiança. */
export function amostra(conversao, melhora) {
  const p1 = conversao / 100, p2 = p1 * (1 + melhora / 100);
  if (!(p1 > 0 && p1 < 1 && p2 > 0 && p2 < 1 && p1 !== p2)) throw new Error("conversão e melhora precisam dar porcentagens entre 0 e 100, diferentes");
  return Math.ceil(((1.96 + 0.8416) ** 2 * (p1 * (1 - p1) + p2 * (1 - p2))) / (p2 - p1) ** 2);
}

function principal([comando, ...resto]) {
  const valor = (nome) => { const i = resto.indexOf(`--${nome}`); if (i < 0 || !resto[i + 1]) throw new Error(`falta --${nome}`); return resto[i + 1]; };
  const reais = (n) => `R$ ${n.toFixed(2).replace(".", ",")}`, pct = (n) => `${(100 * n).toFixed(1).replace(".", ",")}%`;
  if (comando === "comparar") {
    const lado = (nome) => { const v = valor(nome).split(","); if (v.length !== 3) throw new Error(`--${nome} é eventos,vendas,líquido (use ponto nos centavos)`); const [eventos, vendas, liquido] = v.map(Number); return { eventos, vendas, liquido }; };
    const r = comparar(lado("a"), lado("b"));
    console.log(`Vendas por evento    A ${pct(r.a.conversao)}   B ${pct(r.b.conversao)}`);
    console.log(`Líquido por evento   A ${reais(r.a.porEvento)}   B ${reais(r.b.porEvento)}`);
    console.log(`B menos A            ${reais(r.diferenca)}, entre ${reais(r.faixa[0])} e ${reais(r.faixa[1])}`);
    if (r.chanceB !== null) console.log(`Chance de B render mais: ${pct(r.chanceB)}`);
    console.log(r.decisao);
  } else if (comando === "amostra") console.log(`${amostra(Number(valor("conversao")), Number(valor("melhora"))).toLocaleString("pt-BR")} eventos criados por lado`);
  else throw new Error("use: comparar ou amostra (veja o topo do arquivo)");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { principal(process.argv.slice(2)); } catch (e) { console.error(`erro: ${e.message}`); process.exitCode = 1; }
}
