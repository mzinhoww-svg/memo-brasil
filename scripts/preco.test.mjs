import assert from "node:assert/strict";
import { test } from "node:test";
import { amostra, comparar, normal } from "./preco.mjs";

const lado = (eventos, vendas, liquido) => ({ eventos, vendas, liquido });

test("normal acumulada nos pontos conhecidos", () => {
  for (const [z, p] of [[0, 0.5], [1.96, 0.975], [-1.96, 0.025], [1, 0.8413]]) assert.ok(Math.abs(normal(z) - p) < 1e-4);
});
test("os números de 24/12/2026 (52 eventos, nenhuma venda) mandam esperar", () => assert.match(comparar(lado(52, 0, 28), lado(52, 0, 38)).decisao, /^ESPERAR: menos de 25/));
test("24 vendas ainda é pouco, mesmo com diferença enorme", () => assert.match(comparar(lado(1000, 200, 28), lado(1000, 24, 28)).decisao, /^ESPERAR: menos de 25/));
test("decide pelo líquido por evento, não pela conversão", () => {
  const r = comparar(lado(5000, 400, 9), lado(5000, 300, 28)); // B vende menos e rende mais
  assert.ok(r.b.conversao < r.a.conversao);
  assert.match(r.decisao, /^FICAR COM B/);
  assert.match(comparar(lado(5000, 300, 28), lado(5000, 400, 9)).decisao, /^FICAR COM A/);
});
test("diferença pequena com vendas suficientes: esperar", () => assert.match(comparar(lado(1000, 40, 28), lado(1000, 43, 28)).decisao, /pode ser acaso/));
test("amostra: 4% para 5,2% pede uns 4,8 mil eventos por lado", () => assert.ok(Math.abs(amostra(4, 30) - 4780) < 5, String(amostra(4, 30))));
test("entrada impossível é recusada", () => {
  assert.throws(() => comparar(lado(10, 11, 1), lado(10, 1, 1)));
  assert.throws(() => amostra(0, 30));
});
