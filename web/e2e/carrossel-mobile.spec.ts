import { expect, test, type Page } from "@playwright/test";
import { createViaWizard } from "./helpers";

// Seletor de planos no celular (390x844): rolagem nativa, sem rolagem horizontal da página.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

const noPageHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test("Plano: o trilho rola por gesto sem selecionar; o toque seleciona", async ({ page }) => {
  const { id } = await createViaWizard(page, { reveal: "desligada", title: "Planos" });
  await page.goto(`/painel/${id}/plano`);
  const group = page.getByRole("radiogroup", { name: "Plano do evento" });
  if (!(await group.isVisible().catch(() => false))) test.skip(true, "ramo do checkout sem o seletor Revela");
  const checked = () => page.getByRole("radio", { checked: true }).getAttribute("aria-label");
  const before = await checked();
  const track = page.locator(".cx--plans .cx-track");
  const scrollable = await track.evaluate((t) => t.scrollWidth > t.clientWidth);
  if (scrollable) {
    await track.evaluate((t) => { t.scrollTo({ left: t.scrollWidth, behavior: "instant" as ScrollBehavior }); });
    await expect.poll(() => track.evaluate((t) => t.scrollLeft)).toBeGreaterThan(0);
  }
  expect(await checked()).toBe(before);
  const last = page.getByRole("radio").last();
  await last.scrollIntoViewIfNeeded();
  await last.click();
  await expect(last).toHaveAttribute("aria-checked", "true");
  expect(await noPageHScroll(page)).toBe(true);
});
