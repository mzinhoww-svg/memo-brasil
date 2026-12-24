import { test, expect, type Page } from "@playwright/test";
import { seedHost, escolheHoje } from "./helpers";

/** Os 8 passos do assistente em 360×640 (o celular mais apertado): a ação principal é alcançável e nada passa da largura. */
test("assistente em 360×640: ação principal alcançável e sem rolagem lateral nos 7 passos", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/criar");
  await seedHost(page, "Emy");
  const problems: string[] = [];
  const check = async (passo: number) => {
    const cta = page.getByRole("button", { name: /Próximo|Continuar|Criar câmera/ }).first();
    await cta.waitFor();
    await cta.scrollIntoViewIfNeeded();
    const b = (await cta.boundingBox())!;
    if (b.y < 0 || b.y + b.height > 641) problems.push(`passo ${passo}: ação fora da tela (y=${Math.round(b.y)}, h=${Math.round(b.height)})`);
    if (b.x < 0 || b.x + b.width > 361) problems.push(`passo ${passo}: ação fora da largura`);
    if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) problems.push(`passo ${passo}: rolagem lateral`);
  };
  const next = async (passo: number) => { await check(passo); await page.getByRole("button", { name: "Próximo" }).click(); };
  await check(1); await page.getByRole("button", { name: "Próximo" }).click(); // 1 embalagem
  await page.getByLabel("Nome do evento").fill("Teste 360");
  await next(2);
  await escolheHoje(page);
  await next(3);
  await page.getByRole("button", { name: /Quando a festa acabar/ }).click();
  await next(4);
  await next(5);
  await next(6);
  await page.getByRole("heading", { level: 1, name: "Tudo pronto" }).waitFor();
  await check(7);
  expect(problems).toEqual([]);
});

/** Teclado aberto no passo 2: a área visível cai para ~340 px (o iOS não redimensiona a página). Campo e "Próximo" continuam alcançáveis rolando a folha. */
test("passo 2 com teclado aberto (360×340): campo e Próximo alcançáveis", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/criar");
  await seedHost(page, "Emy");
  await page.getByRole("button", { name: "Próximo" }).click();
  const campo = page.getByLabel("Nome do evento");
  await campo.waitFor();
  await page.setViewportSize({ width: 360, height: 340 });
  await campo.focus();
  await campo.scrollIntoViewIfNeeded();
  const c = (await campo.boundingBox())!;
  expect(c.y).toBeGreaterThanOrEqual(0);
  expect(c.y + c.height).toBeLessThanOrEqual(341);
  const cta = page.getByRole("button", { name: "Próximo" });
  await cta.scrollIntoViewIfNeeded();
  const b = (await cta.boundingBox())!;
  expect(b.y).toBeGreaterThanOrEqual(0);
  expect(b.y + b.height).toBeLessThanOrEqual(341);
  // o corpo da página não rola: quem rola é a folha
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1)).toBe(true);
});

/** Festa daqui a 45 dias: já foi recusada pelo banco (duração contada desde a criação passava de 30 dias). */
test("festa daqui a 45 dias: cria, guarda o dia escolhido e o painel conta os dias", async ({ page }) => {
  test.setTimeout(90_000);
  const dia = new Date(Date.now() + 45 * 86_400_000).toISOString().slice(0, 10);
  const next = () => page.getByRole("button", { name: "Próximo" }).click();
  await page.goto("/criar");
  await seedHost(page, "Emy");
  await next();
  await page.getByLabel("Nome do evento").fill("Casa nova");
  await next();
  await page.getByRole("radio", { name: "Outro dia" }).click();
  await page.getByLabel("Dia", { exact: true }).fill(dia);
  await page.getByLabel("Começa", { exact: true }).fill("19:00");
  await page.getByLabel("Termina", { exact: true }).fill("01:00");
  await next();
  await page.getByRole("button", { name: /Quando a festa acabar/ }).click();
  await next();
  await next();
  await next();
  await page.getByRole("button", { name: /Criar câmera/ }).click();
  await page.waitForURL(/\/criar\/pronto\//);
  const id = page.url().split("/criar/pronto/")[1].split(/[/?#]/)[0];
  await page.goto(`/painel/${id}`);
  await expect(page.getByText(/dias para a festa · .* 19:00/)).toBeVisible();
  // mudar o dia em Ajustes chega ao painel
  await page.goto(`/painel/${id}/configuracoes`);
  await page.getByRole("button", { name: /Data da festa/ }).click();
  await page.getByRole("dialog").getByLabel("Dia", { exact: true }).fill(new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10));
  await expect(page.getByRole("dialog").getByText(/^Quem já entrou/)).toHaveCount(0);
  await page.getByRole("button", { name: "Salvar data" }).click();
  await expect(page.getByText(/^Data salva:/)).toBeVisible();
  await page.goto(`/painel/${id}`);
  await expect(page.getByText(/^(59|60|61)$/)).toBeVisible();
  await page.goto("/eventos");
  await expect(page.getByText(/19:00/).first()).toBeVisible();
});
