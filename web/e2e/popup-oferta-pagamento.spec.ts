import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { CHECKOUT, pedidosDoPopup, supabaseFalso } from "./popup/supabase-falso";

/** O pagamento de verdade do plano de 50 com o popup (functional_spec.md, seção 1, Ações). */
const folha = (page: Page) => page.getByRole("dialog", { name: /cabem 150 convidados/ });
const pagar = (page: Page, valor: string) => page.getByRole("button", { name: `Pagar R$ ${valor} com Pix` });
/** Chega ao pagamento vindo de outra tela, para o voltar do navegador ter para onde ir. */
async function abrir(page: Page) {
  await page.goto("/entrar");
  await page.goto(`${CHECKOUT}?plano=ate50&utm_source=teste`);
  await expect(pagar(page, "9,90")).toBeVisible();
}
const semPopup = async (page: Page) => { await page.waitForTimeout(700); await expect(page.getByRole("dialog")).toHaveCount(0); };

test("aceitar abre o pagamento de 150 com o preço do popup; voltar cai no de 50, sem popup; outro voltar sai", async ({ page }, info) => {
  const banco = await supabaseFalso(page);
  await abrir(page);
  await expect(folha(page)).toBeVisible();
  await page.waitForTimeout(500); // a folha termina de entrar
  await page.screenshot({ path: info.outputPath("pagamento-popup.png") });
  const { violations } = await new AxeBuilder({ page }).include("[role=dialog]").analyze();
  expect(violations).toEqual([]);

  await folha(page).getByRole("button", { name: /Quero 150 por R\$\s19,90/ }).click();
  await expect(pagar(page, "19,90")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${CHECKOUT}\\?plano=ate150&utm_source=teste$`));
  await semPopup(page);
  await expect(page).toHaveURL(/plano=ate150/); // a folha não desfez a troca
  await page.screenshot({ path: info.outputPath("pagamento-150.png") });
  expect(pedidosDoPopup(banco)).toEqual(["upsell_open:antes_de_pagar", "upsell_mark:antes_de_pagar:visto", "upsell_mark:antes_de_pagar:aceitou"]);

  await page.goBack();
  await expect(page).toHaveURL(/plano=ate50/);
  await expect(pagar(page, "9,90")).toBeVisible();
  await semPopup(page);
  await page.reload();
  await expect(pagar(page, "9,90")).toBeVisible();
  await semPopup(page);
  await page.goBack();
  await expect(page).toHaveURL(/\/entrar/);
  expect(banco.vistos.get("antes_de_pagar")).toBe("aceitou");
});

test("com presente, o resumo mostra o preço cheio, o desconto e o prazo; sem ele, só o total", async ({ page }, info) => {
  await supabaseFalso(page);
  await page.goto(`${CHECKOUT}?plano=ate150`);
  await expect(pagar(page, "19,90")).toBeVisible();
  await expect(page.locator(".order-p s")).toHaveText(/em vez de\s+R\$ 29,90/);
  await expect(page.getByTestId("desconto")).toHaveText(/DescontoVale até .+ às? \d+h.*− R\$ 10,00/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).include("main").analyze()).violations).toEqual([]);
  await page.screenshot({ path: info.outputPath("pagamento-desconto.png") });
  await page.goto(`${CHECKOUT}?plano=ate50`);
  await expect(pagar(page, "9,90")).toBeVisible();
  await expect(page.getByTestId("desconto")).toHaveCount(0);
});

test("recarregar o pagamento de 150 continua nele", async ({ page }) => {
  await supabaseFalso(page);
  await abrir(page);
  await folha(page).getByRole("button", { name: /Quero 150/ }).click();
  await expect(pagar(page, "19,90")).toBeVisible();
  await page.reload();
  await expect(pagar(page, "19,90")).toBeVisible();
  await semPopup(page);
});

test("fechar pelo voltar do celular fica no pagamento de 50, sem cotar de novo, e recarregar não repete", async ({ page }) => {
  const banco = await supabaseFalso(page);
  await abrir(page);
  await expect(folha(page).getByRole("button", { name: "Fechar" })).toBeFocused(); // a folha já pôs a entrada dela no histórico
  await page.goBack();
  await semPopup(page);
  await expect(page).toHaveURL(/plano=ate50/);
  await expect(pagar(page, "9,90")).toBeEnabled();
  expect(banco.pedidos.filter((p) => p.startsWith("payments_quote"))).toEqual(["payments_quote:ate50"]);
  expect(banco.vistos.get("antes_de_pagar")).toBe("ficou");
  await page.reload();
  await expect(pagar(page, "9,90")).toBeVisible();
  await semPopup(page);
});

test("recarregar com o popup aberto não mostra de novo", async ({ page }) => {
  await supabaseFalso(page);
  await abrir(page);
  await expect(folha(page)).toBeVisible();
  await page.reload();
  await expect(pagar(page, "9,90")).toBeVisible();
  await semPopup(page);
});

test("quem já mexeu no pagamento não é interrompido, e nada é marcado", async ({ page }) => {
  const banco = await supabaseFalso(page, { demora: 800 });
  await abrir(page);
  await page.getByLabel("CPF ou CNPJ").fill("1"); // só preencher não conta: o toque sim
  await page.getByLabel("CPF ou CNPJ").click();
  await page.waitForTimeout(500);
  await semPopup(page);
  expect(pedidosDoPopup(banco)).toEqual(["upsell_open:antes_de_pagar"]);
});

test("sem a migração, o pagamento é o de sempre", async ({ page }) => {
  const banco = await supabaseFalso(page, { migrado: false });
  await abrir(page);
  await semPopup(page);
  await expect(pagar(page, "9,90")).toBeEnabled();
  expect(pedidosDoPopup(banco)).toEqual(["upsell_open:antes_de_pagar"]);
});
