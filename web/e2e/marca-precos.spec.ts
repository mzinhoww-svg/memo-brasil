import { expect, type Page } from "@playwright/test";
import { abrir, test } from "./marca/pagina";
import { TELAS } from "./marca/telas";

/** Onde o anfitrião lê preço, e o elemento que o mostra. */
const PRECOS: [string, string][] = [
  ["Camera-publicar", ".rv-plan__price"],
  ["Pagamento-resumo", ".order-p"],
  ["Pagamento-resumo", ".rv-group .rv-row__end"],
  ["Pagamento-trocar-plano", ".rv-plan__price"],
  ["Pagamento-trocar-plano", '[data-testid="plano-atual"] .topo__p'],
  ["Apoio-precos", ".pplan strong"],
];

/** Troca o texto por um preço com centavos e mede: linhas ocupadas e o que passou da borda da tela ou do cartão. */
const medir = (page: Page, seletor: string) => page.locator(seletor).evaluateAll((els) => els.map((el) => {
  el.textContent = "R$ 189,90";
  const faixa = document.createRange();
  faixa.selectNodeContents(el);
  const linhas = new Set([...faixa.getClientRects()].map((r) => Math.round(r.top))).size;
  const cartao = (el.closest(".rv-plan, .pplan, .order, .rv-row, .topo") ?? document.body).getBoundingClientRect();
  return { linhas, sobra: Math.max(0, Math.round(faixa.getBoundingClientRect().right - cartao.right)) };
}));

for (const [id, seletor] of PRECOS) {
  test(`preço em uma linha a 320 px: ${id} ${seletor}`, async ({ tela: page }) => {
    await abrir(page, TELAS.find((t) => t.id === id)!, { largura: 320, altura: 640 });
    const precos = await medir(page, seletor);
    expect(precos.length).toBeGreaterThan(0);
    expect(precos.filter((p) => p.linhas !== 1 || p.sobra)).toEqual([]);
  });
}

test("resumo do pedido: o preço fica na coluna do plano, não embaixo da câmera", async ({ tela: page }) => {
  for (const largura of [320, 390]) {
    await abrir(page, TELAS.find((t) => t.id === "Pagamento-resumo")!, { largura });
    const nome = (await page.locator(".order-t").boundingBox())!;
    const preco = (await page.locator(".order-p").boundingBox())!;
    expect(Math.abs(preco.x - nome.x)).toBeLessThanOrEqual(1);
  }
});
