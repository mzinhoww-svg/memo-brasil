import { expect, test, type Page } from "@playwright/test";
import { createViaWizard, postViaFile, switchPerson } from "./helpers";

// a tela de foto pede a câmera antes de aceitar um arquivo
test.use({ permissions: ["camera"], launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } });

/** Movimento entre telas: site, criação do evento, painel e revelação. O fim de cada animação é a tela que já existia parada. */
const guardadas = (page: Page) => page.getByTestId("demo-filme").locator('[data-pose="guardada"]');

for (const [largura, altura] of [[390, 844], [390, 664], [360, 640], [320, 568]]) {
  test(`a câmera de teste cabe inteira na primeira tela em ${largura}×${altura}`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: altura });
    await page.goto("/");
    const foto = (await page.getByTestId("demo-visor").boundingBox())!;
    expect(foto.y).toBeGreaterThanOrEqual(0);
    expect(foto.y + foto.height).toBeLessThanOrEqual(altura);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largura);
  });
}

test.describe("site no celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("a demonstração tira só uma foto sozinha", async ({ page }) => {
    await page.goto("/");
    await expect(guardadas(page)).toHaveCount(1, { timeout: 15_000 });
    await page.waitForTimeout(3000);
    await expect(guardadas(page)).toHaveCount(1);
  });

  test("tocar na foto fotografa e arrastar só muda o enquadramento; com menos movimento nada dispara sozinho", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    const visor = page.getByTestId("demo-visor"), caixa = (await visor.boundingBox())!, x = caixa.x + caixa.width / 2, y = caixa.y + caixa.height / 2;
    await page.waitForTimeout(3000);
    await expect(guardadas(page)).toHaveCount(0);
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 60, y, { steps: 5 }); await page.mouse.up();
    await page.waitForTimeout(500);
    await expect(guardadas(page)).toHaveCount(0);
    await page.mouse.click(x, y);
    await expect(guardadas(page)).toHaveCount(1);
  });

  test("da mesa ao álbum: a cena acaba com as três cópias à vista e nada sobrando", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const rolo = page.getByTestId("rolo"), copias = rolo.locator(".nv-copia:not([data-voo])");
    await expect(rolo).toHaveAttribute("data-cena", "espera");
    await rolo.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().bottom + scrollY - innerHeight, behavior: "instant" }));
    await expect(rolo).not.toHaveAttribute("data-cena", /./, { timeout: 15_000 });
    await expect(rolo.locator("[data-voo]")).toHaveCount(0);
    for (const c of await copias.all()) await expect(c).toHaveCSS("opacity", "1");
  });

  test("com menos movimento, a cena da festa já nasce pronta", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByTestId("rolo")).not.toHaveAttribute("data-cena", /./);
  });

  test("a câmera e o nome escolhidos no site chegam na criação, sem sobrar imagem voando", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { voou: string | null };
      w.voou = null;
      new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n instanceof HTMLImageElement && n.dataset.testid === "mascote-em-voo") w.voou = n.src; }))).observe(document, { childList: true, subtree: true });
    });
    await page.goto("/", { waitUntil: "networkidle" });
    const turma = page.getByTestId("turma"), usar = turma.getByRole("link", { name: "Usar esta câmera" });
    await turma.getByRole("button", { name: "Noite" }).click();
    await turma.getByRole("textbox", { name: "Nome da festa" }).fill("Bia faz 30");
    await usar.click();
    await page.waitForURL(/\/criar\?embalagem=noite$/);
    expect(await page.evaluate(() => (window as unknown as { voou: string | null }).voou)).toMatch(/landing-noite\.webp$/);
    await expect(page.getByRole("radio", { name: "Noite" })).toBeChecked();
    await expect(page.getByTestId("mascote-em-voo")).toHaveCount(0, { timeout: 10_000 });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("button", { name: "Próximo" }).click();
    await expect(page.getByLabel("Nome do evento")).toHaveValue("Bia faz 30");
  });
});

test.describe("no app", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("a linha tocada no painel vira o título, e voltar devolve à mesma linha", async ({ page }) => {
    const { id } = await createViaWizard(page, { title: "Ida e volta" });
    await page.goto(`/painel/${id}`);
    const linha = page.locator(`.pcard[href="/painel/${id}/convidados"]`);
    await linha.click();
    await page.waitForURL(/\/convidados$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Convidados");
    await page.getByRole("button", { name: /^Voltar/ }).first().click();
    await page.waitForURL(new RegExp(`/painel/${id}$`));
    await expect(linha).toBeFocused();
    await expect(linha).toBeInViewport();
  });

  test("no computador a volta devolve o foco ao item do menu lateral", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const { id } = await createViaWizard(page, { title: "Ida e volta larga" });
    await page.goto(`/painel/${id}`);
    const item = page.getByRole("navigation", { name: "Seções do painel" }).locator(`a[href="/painel/${id}/convidados"]`);
    await expect(page.locator(".dz-side")).toBeHidden();
    await item.click();
    await page.waitForURL(/\/convidados$/);
    await page.getByRole("button", { name: /^Voltar/ }).first().click();
    await page.waitForURL(new RegExp(`/painel/${id}$`));
    await expect(item).toBeFocused();
  });

  test("Festa revelada: com recado de uma linha, a primeira foto já aparece na primeira tela", async ({ page }) => {
    const { code, id } = await createViaWizard(page, { title: "Foto primeiro", reveal: "desligada" });
    await page.goto(`/painel/${id}/aviso`);
    await page.getByLabel("Mensagem").fill("Bolo às 21h, na varanda.");
    await page.getByRole("button", { name: "Enviar aviso" }).click();
    await page.waitForURL(new RegExp(`/painel/${id}$`));
    await switchPerson(page, code, "Ana");
    await postViaFile(page, code);
    await page.goto(`/e/${code}/agora`);
    await expect(page.getByText("Bolo às 21h, na varanda.")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "1 foto de 1 pessoa" })).toBeVisible();
    const foto = (await page.locator("article.cv-post .cv-print").first().boundingBox())!;
    expect(foto.y).toBeLessThanOrEqual(450);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test("as fotos da revelação são as primeiras da lista, na mesma ordem", async ({ page }) => {
    const t0 = Date.now(), hora = new Date(t0 + 5 * 60_000).toISOString();
    await page.clock.install({ time: t0 });
    const { code } = await createViaWizard(page, { title: "Três na mesa", reveal: { date: hora.slice(0, 10), time: hora.slice(11, 16), tz: "UTC" } });
    // a mesa leva uma foto de quem olha e duas dos outros: aqui não é a ordem do relógio
    for (const nome of ["Ana", "Beto"]) { await switchPerson(page, code, nome); await postViaFile(page, code); await postViaFile(page, code); }
    await page.goto(`/e/${code}/agora`);
    await expect(page.getByTestId("etiqueta-fase").filter({ hasText: "No filme" })).toBeVisible();
    await page.clock.fastForward("06:00");
    const ver = page.getByRole("button", { name: "Ver as fotos" });
    await expect(ver).toBeVisible({ timeout: 10_000 });
    await expect(page.locator("[data-revelou]")).toHaveCount(3);
    const mesa = await page.locator("[data-revelou]").evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.revelou));
    await ver.click();
    await expect(page.getByTestId("transicao-revelacao")).toHaveCount(0);
    const lista = page.locator("article.cv-post");
    await expect(lista).toHaveCount(4);
    expect((await lista.evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.postId))).slice(0, 3)).toEqual(mesa);
    await expect(page.locator('[style*="rv-foto"]')).toHaveCount(0);
  });
});
