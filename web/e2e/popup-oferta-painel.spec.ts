import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { CHECKOUT, PAINEL, pedidosDoPopup, supabaseFalso } from "./popup/supabase-falso";

/** O painel de verdade com o grátis cheio (functional_spec.md, seção 3). */
const folha = (page: Page) => page.getByRole("dialog", { name: "Abra espaço para mais 140 convidados" });
const pagar = (page: Page, valor: string) => page.getByRole("button", { name: `Pagar R$ ${valor} com Pix` });
const semPopup = async (page: Page) => { await page.waitForTimeout(700); await expect(page.getByRole("dialog")).toHaveCount(0); };
async function abrir(page: Page) {
  await page.goto("/entrar");
  await page.goto(PAINEL);
  await expect(page.getByRole("heading", { name: "15 anos da Duda" }).first()).toBeVisible();
}

for (const [botao, plano, valor, escolha] of [[/Quero 150 por R\$\s23,92/, "ate150", "23,92", "aceitou"], [/Quero 50 por R\$\s9,90/, "ate50", "9,90", "ficou"]] as const) {
  test(`com 10 de 10, o botão do plano ${plano} abre o pagamento dele, sem outro popup; voltar cai no painel, também sem`, async ({ page }, info) => {
    const banco = await supabaseFalso(page, { convidados: 10 });
    await abrir(page);
    await expect(folha(page)).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: info.outputPath("painel-popup.png") });
    expect((await new AxeBuilder({ page }).include("[role=dialog]").analyze()).violations).toEqual([]);
    await folha(page).getByRole("button", { name: botao }).click();
    await expect(pagar(page, valor)).toBeVisible();
    await semPopup(page);
    await expect(page).toHaveURL(new RegExp(`${CHECKOUT}\\?plano=${plano}`));
    expect(banco.vistos.get("limite")).toBe(escolha);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${PAINEL}$`));
    await expect(page.getByTestId("upgrade-aviso")).toBeVisible();
    await semPopup(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/entrar/);
  });
}

test("o X só fecha: o aviso do painel continua, e recarregar não repete", async ({ page }) => {
  const banco = await supabaseFalso(page, { convidados: 10 });
  await abrir(page);
  await folha(page).getByRole("button", { name: "Fechar" }).click();
  await semPopup(page);
  await expect(page).toHaveURL(new RegExp(`${PAINEL}$`));
  await expect(page.getByTestId("upgrade-aviso")).toBeVisible();
  expect(banco.vistos.get("limite")).toBe("ficou");
  await page.reload();
  await expect(page.getByTestId("upgrade-aviso")).toBeVisible();
  await semPopup(page);
});

test("com 9 de 10 nem pergunta; sem a migração, o painel é o de sempre", async ({ page }) => {
  const banco = await supabaseFalso(page, { convidados: 9, migrado: false });
  await abrir(page);
  await expect(page.getByTestId("upgrade-aviso")).toBeVisible();
  await semPopup(page);
  expect(pedidosDoPopup(banco)).toEqual([]);
  banco.convidados = 10;
  await page.reload();
  await expect(page.getByTestId("upgrade-aviso")).toBeVisible();
  await semPopup(page);
  expect(pedidosDoPopup(banco)).toEqual(["upsell_open:limite"]);
});

test("sem convidado o painel não oferece plano; com o primeiro, o presente aparece", async ({ page }) => {
  const banco = await supabaseFalso(page, { convidados: 0 });
  await page.goto(PAINEL);
  await expect(page.getByRole("heading", { name: "A festa começou!" })).toBeVisible();
  await page.waitForTimeout(700);
  await expect(page.getByTestId("presente-boas-vindas")).toHaveCount(0);
  banco.convidados = 1;
  await page.reload();
  await expect(page.getByTestId("presente-boas-vindas")).toBeVisible();
  await expect(page.getByRole("heading", { name: "A festa começou!" })).toHaveCount(0);
});
