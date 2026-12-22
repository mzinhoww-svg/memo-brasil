import { expect, test, type Page } from "@playwright/test";
import { createViaWizard, postViaFile, switchPerson } from "./helpers";

/** Nova marca, fase 3: a cor da fase acompanha a revelação e só troca quando a animação acaba. */
// a câmera falsa do Chromium evita que o pedido de permissão entre na frente da foto escolhida do aparelho
test.use({ permissions: ["camera"], launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } });
const MIN = 60_000;
const emUtc = (ms: number) => { const d = new Date(ms); return { date: d.toISOString().slice(0, 10), time: d.toISOString().slice(11, 16), tz: "UTC" }; };
const fase = (page: Page) => page.locator("[data-fase]").first();

for (const movimento of ["no-preference", "reduce"] as const) {
  test(`a fase troca no fim da revelação e o anúncio sai (movimento: ${movimento})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: movimento });
    const t0 = Date.now();
    await page.clock.install({ time: t0 });
    const { code } = await createViaWizard(page, { title: "Fase", reveal: emUtc(t0 + 20 * MIN) });
    await switchPerson(page, code, "Ana");
    await postViaFile(page, code);
    await page.goto(`/e/${code}/agora`);
    await expect(fase(page)).toHaveAttribute("data-fase", "guardada");
    await expect(page.getByTestId("etiqueta-fase")).toHaveText("No filme");

    // anota a fase em cada quadro enquanto a capa está na tela
    await page.evaluate(() => {
      const w = window as unknown as { __comCapa: string[] };
      w.__comCapa = [];
      new MutationObserver(() => {
        if (document.querySelector("[data-testid='revelacao-capa']")) w.__comCapa.push(document.querySelector("[data-fase]")!.getAttribute("data-fase")!);
      }).observe(document.body, { subtree: true, childList: true, attributes: true });
    });
    await page.clock.fastForward("21:00");
    const momento = page.getByRole("dialog", { name: "Revelação das fotos" });
    await expect(momento).toBeVisible();
    await expect(momento.getByRole("status")).toHaveText("As fotos foram reveladas", { timeout: 8000 });
    await expect(fase(page)).toHaveAttribute("data-fase", "revelada");
    const comCapa = await page.evaluate(() => (window as unknown as { __comCapa: string[] }).__comCapa);
    expect(comCapa.length).toBeGreaterThan(0);
    expect(new Set(comCapa)).toEqual(new Set(["guardada"]));

    await page.getByRole("button", { name: "Ver as fotos" }).click();
    await expect(page.getByTestId("etiqueta-fase")).toHaveText("Reveladas");
    await page.reload(); // uma vez por evento: ao voltar não toca de novo
    await expect(page.locator("article.cv-post")).toHaveCount(1);
    await expect(momento).toHaveCount(0);
    await expect(fase(page)).toHaveAttribute("data-fase", "revelada");
  });
}

test("Pular mostra as fotos na hora e o anúncio sai do mesmo jeito", async ({ page }) => {
  test.setTimeout(120_000);
  const t0 = Date.now();
  await page.clock.install({ time: t0 });
  const { code } = await createViaWizard(page, { title: "Pular", reveal: emUtc(t0 + 20 * MIN) });
  await switchPerson(page, code, "Ana");
  await postViaFile(page, code);
  await page.goto(`/e/${code}/agora`);
  await expect(page.getByTestId("etiqueta-fase")).toHaveText("No filme");
  // animação bem lenta: se a capa sair, foi o botão
  await page.evaluate(() => {
    const animar = Element.prototype.animate;
    Element.prototype.animate = function (...a) { const x = animar.apply(this, a); x.playbackRate = 0.05; return x; };
  });
  await page.clock.fastForward("21:00");
  await page.getByRole("button", { name: "Pular" }).click();
  await expect(page.getByRole("dialog", { name: "Revelação das fotos" })).toHaveCount(0);
  await expect(fase(page)).toHaveAttribute("data-fase", "revelada");
  await expect(page.getByRole("status").filter({ hasText: "As fotos foram reveladas" })).toHaveCount(1);
});

test("evento sem revelação já nasce na fase revelada", async ({ page }) => {
  const { code } = await createViaWizard(page, { title: "Na hora", reveal: "desligada" });
  await switchPerson(page, code, "Ana");
  await expect(fase(page)).toHaveAttribute("data-fase", "revelada");
  await expect(page.getByTestId("etiqueta-fase").filter({ hasText: "No filme" })).toHaveCount(0);
});

test("sem revelação, a pilha de poses da câmera não é azul nem tem cadeado", async ({ page }) => {
  const { code } = await createViaWizard(page, { title: "Na hora", reveal: "desligada" });
  await switchPerson(page, code, "Ana");
  await page.goto(`/e/${code}/postar`);
  const pilha = page.locator(".filmstack");
  await expect(pilha).toBeVisible({ timeout: 15_000 });
  const visto = await pilha.evaluate((p) => {
    const cor = (v: string) => { const e = document.createElement("i"); e.style.color = v; p.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
    return { folhas: [...p.querySelectorAll("i")].map((i) => getComputedStyle(i).backgroundColor), neutro: cor("var(--surface-3)"), cadeados: [...p.querySelectorAll("svg")].filter((x) => getComputedStyle(x).display !== "none").length };
  });
  expect(visto.folhas.length).toBeGreaterThan(0);
  expect(new Set(visto.folhas)).toEqual(new Set([visto.neutro]));
  expect(visto.cadeados).toBe(0);
});
