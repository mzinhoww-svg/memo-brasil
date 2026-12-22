import { expect, test, type Page } from "@playwright/test";

/** Landing nova: câmera de teste, turma em 3D sob demanda, botão fixo e nenhum pedido para fora do próprio domínio. */
const H1 = "A câmera dos convidados para o seu evento.";
const botao = (page: Page, name: string) => page.getByTestId("topo").getByRole("button", { name, exact: true });
const pose = (page: Page, estado: string) => page.getByTestId("demo-filme").locator(`[data-pose="${estado}"]`);
/** O disparo ignora toques a menos de 400 ms um do outro. */
async function fotografa(page: Page, vezes: number) {
  for (let i = 1; i <= vezes; i++) {
    await expect(async () => { if ((await pose(page, "guardada").count()) < i) await botao(page, "Fotografar").click(); await expect(pose(page, "guardada")).toHaveCount(i, { timeout: 200 }); }).toPass();
  }
}

test("quatro poses ficam guardadas, revelam juntas e o filme novo troca de festa; o h1 nunca muda", async ({ page }) => {
  await page.goto("/");
  const h1 = page.getByRole("heading", { level: 1 }), conta = page.getByTestId("demo-conta"), topo = page.getByTestId("topo");
  await expect(h1).toHaveText(H1);
  await expect(conta).toHaveText("4poses no filme");
  await fotografa(page, 1);
  // guardada é quadro com cadeado: a imagem da foto não aparece no filme antes da revelação
  await expect(pose(page, "guardada").locator("img")).toHaveCount(0);
  await expect(pose(page, "guardada").locator("svg")).toHaveCount(1);
  await fotografa(page, 4);
  await expect(conta).toHaveText("4fotos guardadas");
  await expect(botao(page, "Fotografar")).toHaveCount(0);
  await expect(topo).toHaveAttribute("data-fase", "guardada");
  await botao(page, "Revelar agora").click();
  await expect(topo).toHaveAttribute("data-fase", "revelada");
  await expect(conta).toHaveText("4fotos reveladas");
  await expect(pose(page, "revelada").locator("img")).toHaveCount(4);
  await expect(page.getByTestId("frase-do-topo").getByText("Pronto. Agora todo mundo vê.")).toBeVisible();
  await expect(h1).toHaveText(H1);
  await botao(page, "Novo filme").click();
  await expect(pose(page, "vazia")).toHaveCount(4);
  await expect(botao(page, "Aniversário")).toHaveAttribute("aria-pressed", "true");
  await expect(topo.getByText(/A câmera descartável do seu aniversário/)).toBeVisible();
});

test("trocar de festa no meio começa outro filme e muda a frase", async ({ page }) => {
  await page.goto("/");
  await fotografa(page, 2);
  await botao(page, "Formatura").click();
  await expect(pose(page, "vazia")).toHaveCount(4);
  await expect(page.getByText(/A câmera descartável da sua formatura/)).toBeVisible();
  await expect(page.getByTestId("demo-visor")).toHaveAccessibleName(/capelos voando/);
});

test("tudo na câmera de teste funciona pelo teclado", async ({ page }) => {
  await page.goto("/");
  await fotografa(page, 1); // depois da primeira foto a página já hidratou
  const visor = page.getByTestId("demo-visor"), foto = visor.locator("img");
  await visor.focus();
  const antes = await foto.evaluate((i) => (i as HTMLElement).style.left);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => foto.evaluate((i) => (i as HTMLElement).style.left)).not.toBe(antes);
  for (let i = 0; i < 5; i++) await page.keyboard.press("Tab"); // quatro festas e o botão
  await expect(botao(page, "Fotografar")).toBeFocused();
  for (let i = 2; i <= 4; i++) { await page.waitForTimeout(450); await page.keyboard.press("Enter"); await expect(pose(page, "guardada")).toHaveCount(i); }
  await botao(page, "Revelar agora").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("topo")).toHaveAttribute("data-fase", "revelada");
});

test("frase legal e convite no topo; nada é pedido fora do próprio domínio e o 3D só baixa perto da turma", async ({ page, baseURL }) => {
  const pedidos: string[] = [];
  page.on("request", (r) => pedidos.push(r.url()));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/", { waitUntil: "load" });
  await expect(page.getByTestId("topo").getByText(/você aceita os Termos e a Privacidade/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Tenho um convite" })).toHaveAttribute("href", "/entrar#codigo");
  await page.waitForLoadState("networkidle");
  // só as fotos da festa escolhida
  expect(pedidos.filter((u) => /demo\/landing-(aniversario|formatura|carnaval)/.test(u))).toEqual([]);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForLoadState("networkidle");
  const fora = pedidos.filter((u) => !u.startsWith("data:") && !u.startsWith("blob:") && new URL(u).origin !== new URL(baseURL!).origin);
  expect(fora).toEqual([]);
});

test.describe("celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("o pedaço do 3D só é pedido quando a turma chega perto", async ({ page }) => {
    const js: string[] = [];
    page.on("request", (r) => { if (r.resourceType() === "script") js.push(r.url()); });
    await page.goto("/", { waitUntil: "networkidle" });
    const inicio = new Set(js);
    const temThree = async (urls: string[]) => (await Promise.all(urls.map(async (u) => (await (await page.request.get(u)).text()).includes("WebGLRenderer")))).some(Boolean);
    expect(await temThree([...inicio])).toBe(false);
    await page.getByTestId("palco").scrollIntoViewIfNeeded();
    await expect.poll(async () => temThree(js.filter((u) => !inicio.has(u))), { timeout: 20_000 }).toBe(true);
  });

  test("o botão fixo aparece depois do topo e sai antes de cobrir o fim e o rodapé", async ({ page }) => {
    await page.goto("/");
    const fixo = page.getByTestId("cta-fixo");
    await expect(fixo).toHaveAttribute("data-show", "0");
    await page.locator("#precos").scrollIntoViewIfNeeded();
    await expect(fixo).toHaveAttribute("data-show", "1");
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(fixo).toHaveAttribute("data-show", "0");
    const ultimo = page.getByRole("contentinfo").getByRole("link").last();
    expect(await ultimo.evaluate((a) => { const r = a.getBoundingClientRect(); return a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })).toBe(true);
  });
});

test("sem WebGL e com movimento reduzido, a turma fica nas imagens e continua escolhendo", async ({ browser }) => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    const ctx = await browser.newContext({ reducedMotion, serviceWorkers: "block" }), page = await ctx.newPage();
    if (reducedMotion === "no-preference") await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipo: string, ...r: unknown[]) { return tipo.startsWith("webgl") ? null : (original as (...a: unknown[]) => unknown).call(this, tipo, ...r); } as typeof original;
    });
    await page.goto("/");
    const palco = page.getByTestId("palco");
    await palco.scrollIntoViewIfNeeded();
    await palco.getByRole("button", { name: "Casamento" }).click();
    await expect(page.getByTestId("guia")).toContainText("Vestida de branco.");
    await expect(page.getByRole("link", { name: "Usar esta" })).toHaveAttribute("href", "/criar?embalagem=casamento");
    await expect(palco.getByRole("button")).toHaveCount(4);
    await expect(palco).not.toHaveAttribute("data-3d", "true");
    await ctx.close();
  }
});

test("'Usar esta' abre o assistente com a embalagem escolhida", async ({ page }) => {
  await page.goto("/criar?embalagem=noite");
  await expect(page.getByRole("radio", { name: "Noite" })).toBeChecked();
});

test("preço: a régua troca de faixa e o cartão acompanha", async ({ page }) => {
  await page.goto("/");
  const regua = page.getByRole("slider", { name: /convidados/ }), precos = page.locator("#precos");
  await expect(precos.getByRole("link", { name: "Escolher até 150 convidados" })).toBeVisible();
  await expect(async () => { await regua.fill("90"); await expect(precos.getByRole("link", { name: "Escolher até 300 convidados" })).toBeVisible({ timeout: 300 }); }).toPass();
  await precos.getByTestId("faixa-ate50").click();
  await expect(precos.locator("[data-on]").getByRole("link", { name: "Ver a oferta de R$ 9,90" })).toHaveAttribute("href", /\/oferta\?utm_source=site&utm_medium=home&utm_campaign=oferta50$/);
});

test("endereço que não existe tem a mascote, a marca nova e dois caminhos", async ({ page }) => {
  const r = await page.goto("/nao-existe-mesmo");
  expect(r?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Essa página não existe." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute("href", "/");
  await expect(page.locator("main img")).toHaveJSProperty("complete", true);
});
