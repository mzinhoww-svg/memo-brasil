import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { seedHost, escolheHoje } from "./helpers";

/**
 * Poses por plano e pacote "Mais poses".
 * - O ambiente local só tem o plano Grátis; os specs do assistente injetam um catálogo pago de exemplo por `window.__MM_DEV_CATALOG__`
 *   (só existe no build com NEXT_PUBLIC_MM_DEV_TOOLS=1). Nada é cobrado: os testes param antes de criar o evento.
 * - O painel usa a bancada `/dev/plano-painel` (`?atual=`), que mostra o texto que o botão mandaria pagar em [data-testid=pago].
 */
const NATIVO = process.env.NEXT_PUBLIC_VALIDAPAY_CHECKOUT === "1";
const plan = (code: string, name: string, maxGuests: number | null, maxShots: number | null, priceCents: number, isFree = false) => ({ code, name, maxGuests, maxShots, priceCents, isFree, features: [] as string[] });
const CATALOGO = {
  plans: [plan("gratis", "Grátis", 10, 10, 0, true), plan("festa", "Festa", 50, 24, 5990), plan("celebracao", "Celebração", 100, 24, 8900), plan("casamento", "Casamento", 250, 36, 18900), plan("grande", "Grande", 500, null, 34900)],
  packs: [
    { code: "festa_36", baseCode: "festa", name: "Festa + Mais poses", maxGuests: 50, maxShots: 36, baseMaxShots: 24, priceCents: 7980, extraCents: 1990, available: true },
    { code: "celebracao_36", baseCode: "celebracao", name: "Celebração + Mais poses", maxGuests: 100, maxShots: 36, baseMaxShots: 24, priceCents: 10890, extraCents: 1990, available: true },
  ],
};

/** Violações axe (WCAG 2.x A/AA) da tela atual. */
async function axe(page: Page): Promise<string[]> {
  await page.evaluate(() => document.fonts.ready);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return r.violations.map((v) => `[${v.impact}] ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
}

/** Vai até o último passo do assistente (plano). O passo "Quantas poses?" saiu (PR 61): as poses vêm do plano. */
async function chegarNoPlano(page: Page, catalogo: unknown) {
  await page.addInitScript((c) => { (window as unknown as { __MM_DEV_CATALOG__: unknown }).__MM_DEV_CATALOG__ = c; }, catalogo);
  const next = () => page.getByRole("button", { name: "Próximo" }).click();
  await page.goto("/criar");
  await seedHost(page, "Emy");
  await next();
  await page.getByLabel("Nome do evento").fill("Festa da Ana");
  await next(); await escolheHoje(page); await next(); await next(); await next(); await next(); // quando, revelar, filme, quem vê, plano
  await expect(page.getByText("7/7")).toBeVisible();
}

test("assistente: não há passo de poses nem escolha de plano; nasce no Grátis e o tamanho se escolhe no painel", async ({ page }) => {
  await chegarNoPlano(page, CATALOGO);
  await expect(page.getByRole("heading", { name: "Quantas poses?" })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Tudo pronto" })).toBeVisible();
  await expect(page.getByText("Grátis até 10 convidados. Para mais gente, escolha o tamanho no painel.")).toBeVisible();
  await expect(page.getByText("10 por pessoa")).toBeVisible();
  // nem com catálogo pago o assistente oferece plano ou o interruptor Mais poses: isso mora no painel (cartão abaixo)
  await expect(page.getByRole("radio")).toHaveCount(0);
  await expect(page.getByRole("switch", { name: /Mais poses/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Criar câmera" })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});

test.describe("painel · Plano: cartão Mais poses (bancada /dev/plano-painel)", () => {
  test.skip(!NATIVO, "O cartão é conferido no ramo nativo (build com NEXT_PUBLIC_VALIDAPAY_CHECKOUT=1).");

  test("Festa sem o pacote: cartão com R$ 19,90; adicionar paga o plano-variante", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dev/plano-painel?atual=festa");
    const cartao = page.getByTestId("cartao-mais-poses");
    await expect(cartao).toBeVisible();
    await expect(cartao).toContainText("de 24 para 36 por pessoa");
    expect(await axe(page)).toEqual([]);
    await page.getByRole("button", { name: "Adicionar Mais poses · R$ 19,90" }).click();
    await expect(page.getByTestId("pago")).toHaveText("festa_36");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  });
  test("Celebração sem o pacote paga a variante da Celebração", async ({ page }) => {
    await page.goto("/dev/plano-painel?atual=celebracao");
    await page.getByRole("button", { name: "Adicionar Mais poses · R$ 19,90" }).click();
    await expect(page.getByTestId("pago")).toHaveText("celebracao_36");
  });
  test("quem já tem o pacote vê Festa + Mais poses e nenhum cartão; Grátis e pacotes desligados também não", async ({ page }) => {
    await page.goto("/dev/plano-painel?atual=festa_36");
    await expect(page.getByTestId("plano-atual")).toContainText(/Festa \+ Mais poses\s*R\$ 48,90/);
    await expect(page.getByTestId("cartao-mais-poses")).toHaveCount(0);
    await page.goto("/dev/plano-painel");
    await expect(page.getByTestId("cartao-mais-poses")).toHaveCount(0);
    await page.goto("/dev/plano-painel?atual=festa&pacotes=0");
    await expect(page.getByRole("button", { name: /^Escolher |^Quero |^Trocar para/ })).toBeVisible();
    await expect(page.getByTestId("cartao-mais-poses")).toHaveCount(0);
  });
});

test("link com ?plano=festa: criar no Grátis e seguir direto para o plano escolhido no painel, sem popup", async ({ page }) => {
  await page.addInitScript((c) => { (window as unknown as { __MM_DEV_CATALOG__: unknown }).__MM_DEV_CATALOG__ = c; }, CATALOGO);
  const next = () => page.getByRole("button", { name: "Próximo" }).click();
  await page.goto("/criar?plano=festa");
  await seedHost(page, "Emy");
  await next();
  await page.getByLabel("Nome do evento").fill("Festa da Ana");
  await next(); await escolheHoje(page); await next(); await next(); await next(); await next();
  await expect(page.getByTestId("aviso-aceite")).toContainText("Ao continuar, você aceita os Termos de Uso");
  await page.getByRole("button", { name: "Criar câmera" }).click();
  await expect(page.getByRole("dialog", { name: "Antes de criar" })).toHaveCount(0);
  await page.waitForURL(/\/painel\/[^/]+\/plano\?plano=festa$/);
});
