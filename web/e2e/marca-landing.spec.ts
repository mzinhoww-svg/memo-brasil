import { expect, test, type Page } from "@playwright/test";

/** Landing nova: câmera de teste, turma com o nome da festa, botão fixo e nenhum pedido para fora do próprio domínio. */
const H1 = "A câmera dos convidados para o seu evento.";
const botao = (page: Page, name: string) => page.getByTestId("topo").getByRole("button", { name, exact: true });
const pose = (page: Page, estado: string) => page.getByTestId("demo-filme").locator(`[data-pose="${estado}"]`);
/** O disparo ignora toques a menos de 400 ms um do outro. */
async function fotografa(page: Page, vezes: number) {
  for (let i = 1; i <= vezes; i++) {
    await expect(async () => { if ((await pose(page, "guardada").count()) < i) await botao(page, "Fotografar").click(); await expect(pose(page, "guardada")).toHaveCount(i, { timeout: 200 }); }).toPass();
  }
}

/** "Revelar agora" espera 600 ms depois da última pose e "Novo filme" 1 s depois de revelar: toque em rajada não pula etapa. */
const vale = (acao: () => Promise<void>, prova: () => Promise<void>) => expect(async () => { await acao(); await prova(); }).toPass();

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
  await vale(() => botao(page, "Revelar agora").click(), () => expect(topo).toHaveAttribute("data-fase", "revelada", { timeout: 300 }));
  await expect(conta).toHaveText("4fotos reveladas");
  await expect(pose(page, "revelada").locator("img")).toHaveCount(4);
  await expect(page.getByTestId("frase-do-topo").getByText("Pronto. Agora todo mundo vê.")).toBeVisible();
  await expect(h1).toHaveText(H1);
  await vale(async () => { if (await botao(page, "Novo filme").count()) await botao(page, "Novo filme").click(); }, () => expect(pose(page, "vazia")).toHaveCount(4, { timeout: 300 }));
  await expect(botao(page, "Aniversário")).toHaveAttribute("aria-pressed", "true");
  await expect(topo.getByText(/A câmera descartável do seu aniversário/)).toBeVisible();
});

test("toque em rajada no mesmo lugar para em cada etapa: não revela nem recomeça sem a pessoa ver", async ({ page }) => {
  await page.goto("/");
  await fotografa(page, 3);
  // a hora de cada toque é dita aqui: numa máquina lenta o relógio real passaria dos 600 ms sozinho
  const fases = await page.evaluate(async () => {
    const topo = document.querySelector<HTMLElement>('[data-testid="topo"]')!, saida: string[] = [], inicio = performance.now() + 60_000;
    const toca = async (nome: string, ms: number) => {
      const toque = new MouseEvent("click", { bubbles: true, cancelable: true });
      Object.defineProperty(toque, "timeStamp", { value: inicio + ms });
      const alvo = [...topo.querySelectorAll("button")].find((b) => b.textContent?.trim() === nome);
      if (!alvo) throw new Error(`sem o botão ${nome}`);
      alvo.dispatchEvent(toque);
      await new Promise((r) => setTimeout(r, 60));
      saida.push(`${topo.dataset.fase} ${topo.querySelectorAll('[data-pose="vazia"]').length}`);
    };
    await toca("Fotografar", 0); await toca("Revelar agora", 60);
    await toca("Revelar agora", 700); await toca("Novo filme", 760);
    return saida;
  });
  expect(fases).toEqual(["guardada 0", "guardada 0", "revelada 0", "revelada 0"]);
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
  await page.waitForTimeout(700); // "Revelar agora" não vale logo depois da quarta pose
  await botao(page, "Revelar agora").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("topo")).toHaveAttribute("data-fase", "revelada");
});

test("frase legal e convite no topo; nada é pedido fora do próprio domínio", async ({ page, baseURL }) => {
  const pedidos: string[] = [];
  page.on("request", (r) => pedidos.push(r.url()));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/", { waitUntil: "load" });
  await expect(page.getByTestId("topo").getByText(/você aceita os Termos e a Privacidade/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Tenho um convite" })).toHaveAttribute("href", "/entrar#codigo");
  await page.waitForLoadState("networkidle");
  // a demo baixa só as fotos da festa escolhida; as outras seções têm as suas, que o navegador adianta conforme a rede
  const deOutraSecao = await page.locator('img[src*="/demo/"]').evaluateAll((l) => l.filter((i) => !i.closest('[data-testid="topo"]')).map((i) => (i as HTMLImageElement).currentSrc || (i as HTMLImageElement).src));
  expect(pedidos.filter((u) => /demo\/landing-(aniversario|formatura|carnaval)/.test(u) && !deOutraSecao.includes(u))).toEqual([]);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForLoadState("networkidle");
  const fora = pedidos.filter((u) => !u.startsWith("data:") && !u.startsWith("blob:") && new URL(u).origin !== new URL(baseURL!).origin);
  expect(fora).toEqual([]);
});

test.describe("celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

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

test("folha aberta dentro do topo fica acima das seções e do botão fixo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("#precos").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("cta-fixo")).toHaveAttribute("data-show", "1");
  const encobertos = await page.evaluate(() => {
    const folha = Object.assign(document.createElement("div"), { style: "position:fixed;inset:0;z-index:1" });
    folha.setAttribute("role", "dialog");
    document.querySelector(".nv-topo")!.append(folha);
    return [100, 400, innerHeight - 30].filter((y) => document.elementFromPoint(innerWidth / 2, y) !== folha);
  });
  expect(encobertos).toEqual([]);
});

test("turma: trocar de câmera troca a imagem e o endereço, sem mudar a altura da seção", async ({ page }) => {
  for (const width of [320, 390, 700, 1024, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const turma = page.getByTestId("turma"), usar = turma.getByRole("link", { name: "Usar esta câmera" }), altura = () => turma.evaluate((e) => Math.round(e.getBoundingClientRect().height));
    const antes = await altura();
    for (const [nome, id] of [["Festa", "festa"], ["Aniversário", "aniversario"], ["Noite", "noite"], ["Casamento", "casamento"]]) {
      await expect(async () => { await turma.getByRole("button", { name: nome }).click(); await expect(usar).toHaveAttribute("href", `/criar?embalagem=${id}`, { timeout: 300 }); }).toPass();
      await expect(turma.getByRole("img", { name: `Câmera ${nome}` })).toBeVisible();
      expect(await altura(), `${nome} em ${width} px`).toBe(antes);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("turma: nome de 60 letras cabe na placa em até três linhas, dentro da cena", async ({ page }) => {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    const placa = page.locator(".nv-tn__placa"), nome = "Bodas de ouro da Maria Aparecida e do Francisco de Oliveira!";
    await page.getByRole("textbox", { name: "Nome da festa" }).fill(nome);
    await expect(placa).toHaveText(nome);
    const m = await placa.evaluate((e) => {
      const r = document.createRange(); r.selectNodeContents(e);
      const c = e.parentElement!.getBoundingClientRect(), p = e.getBoundingClientRect(), estilo = getComputedStyle(e);
      return { linhas: Math.round((e.clientHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom)) / parseFloat(estilo.lineHeight)), dentro: p.left >= 0 && p.right <= innerWidth && p.top >= c.top, cortado: e.scrollWidth > e.clientWidth };
    });
    expect(m.linhas, `${width} px`).toBeLessThanOrEqual(3);
    expect(m, `${width} px`).toMatchObject({ dentro: true, cortado: false });
  }
});

test("turma: pelo teclado a ordem é a da tela, câmeras, nome e botão", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const turma = page.getByTestId("turma"), alvos = [...["Festa", "Casamento", "Aniversário", "Noite"].map((name) => turma.getByRole("button", { name })), turma.getByRole("textbox"), turma.getByRole("link", { name: "Usar esta câmera" })];
  await alvos[0].focus();
  let anterior = 0;
  for (const [i, alvo] of alvos.entries()) {
    if (i) await page.keyboard.press("Tab");
    await expect(alvo).toBeFocused();
    const y = await alvo.evaluate((e) => e.getBoundingClientRect().top + scrollY);
    expect(y).toBeGreaterThanOrEqual(anterior - 1);
    anterior = y;
  }
});

for (const [width, height] of [[390, 844], [360, 740]]) {
  test(`topo em ${width}×${height}: "Grátis até 10" à vista, sem cobrir o botão, a mascote nem a câmera de teste`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const topo = page.getByTestId("topo"), caixa = async (l: ReturnType<Page["locator"]>) => (await l.boundingBox())!;
    const gratis = await caixa(topo.getByText("Grátis até 10 convidados."));
    expect(gratis.y + gratis.height).toBeLessThanOrEqual(height);
    for (const l of [topo.locator(".nv-acoes"), topo.locator(".nv-bicho"), topo.locator(".nv-corpo")]) {
      const o = await caixa(l);
      const livre = gratis.y >= o.y + o.height || gratis.y + gratis.height <= o.y || gratis.x + gratis.width <= o.x || gratis.x >= o.x + o.width;
      expect(livre, JSON.stringify([gratis, o])).toBe(true);
    }
  });
}

test("'Usar esta câmera' abre o assistente com a embalagem escolhida", async ({ page }) => {
  await page.goto("/criar?embalagem=noite");
  await expect(page.getByRole("radio", { name: "Noite" })).toBeChecked();
});

test("preço: a régua troca de faixa e o cartão acompanha", async ({ page }) => {
  await page.goto("/");
  const regua = page.getByRole("slider", { name: /convidados/ }), precos = page.locator("#precos");
  await expect(precos.getByRole("link", { name: "Escolher até 150 convidados" })).toBeVisible();
  await expect(async () => { await regua.fill("90"); await expect(precos.getByRole("link", { name: "Escolher até 300 convidados" })).toBeVisible({ timeout: 300 }); }).toPass();
  await precos.getByTestId("faixa-ate50").click();
  await expect(precos.locator("[data-on]").getByRole("link", { name: "Escolher até 50 convidados" })).toHaveAttribute("href", /\/criar\?plano=ate50$/);
});

test("preço: o trilho da régua é da caixa, que o Safari desenha, e termina no centro da bolinha", async ({ page }) => {
  await page.goto("/");
  const caixa = page.locator(".nv-trilho"), regua = page.locator("#nv-gente");
  for (const pos of [0, 60, 100]) {
    await regua.fill(String(pos));
    const m = await caixa.evaluate((e) => {
      const inteiro = getComputedStyle(e, "::before"), andado = getComputedStyle(e, "::after"), i = e.querySelector("input")!;
      return { largura: e.getBoundingClientRect().width, inteiro: parseFloat(inteiro.width), andado: parseFloat(andado.width), cor: inteiro.backgroundColor, alto: inteiro.height, noInput: getComputedStyle(i, "::before").content };
    });
    expect(m).toMatchObject({ alto: "14px", noInput: "none" });
    expect(Math.abs(m.inteiro - m.largura)).toBeLessThan(1);
    expect(m.cor).not.toBe("rgba(0, 0, 0, 0)");
    expect(Math.abs(m.andado - (26 + (m.largura - 52) * pos / 100))).toBeLessThan(1);
  }
});

test("endereço que não existe tem a mascote, a marca nova e dois caminhos", async ({ page }) => {
  const r = await page.goto("/nao-existe-mesmo");
  expect(r?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Essa página não existe." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute("href", "/");
  await expect(page.locator("main img")).toHaveJSProperty("complete", true);
});
