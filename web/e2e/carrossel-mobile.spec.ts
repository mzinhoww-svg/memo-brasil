import { expect, test, type Page } from "@playwright/test";
import { createViaWizard } from "./helpers";

// Seletor de planos no celular (390x844): planos empilhados, sem rolagem horizontal da página.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

const noPageHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test("Plano: todos os planos cabem na largura; o toque seleciona", async ({ page }) => {
  const { id } = await createViaWizard(page, { reveal: "desligada", title: "Planos" });
  await page.goto(`/painel/${id}/plano`);
  const group = page.getByRole("radiogroup", { name: "Plano do evento" });
  if (!(await group.isVisible().catch(() => false))) test.skip(true, "ramo do checkout sem o seletor Revela");
  // planos empilhados: todos inteiros na largura da tela, sem rolar para o lado
  for (const c of await group.getByRole("radio").all()) {
    const b = (await c.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(390);
  }
  const last = page.getByRole("radio").last();
  await last.scrollIntoViewIfNeeded();
  await last.click();
  await expect(last).toHaveAttribute("aria-checked", "true");
  expect(await noPageHScroll(page)).toBe(true);
});
