import { expect, test, type Page } from "@playwright/test";
import { createViaWizard, seedHost, switchPerson } from "./helpers";
import { descrever, medirContraste, reprovadas } from "./marca/contraste";
import { alvosPequenos, controlesCobertos, rolagemHorizontal, textosCortados } from "./marca/corte";
import { assentar } from "./marca/pagina";

/** Casos de borda da especificação (seção 5) e aceites 1, 3 e 4 nas telas do app de verdade, que a galeria de /dev/revela não mostra. */
test.use({ viewport: { width: 390, height: 844 } });

/** Um navegador sem `:has()` joga fora a regra inteira que o usa. Trocar por uma pseudoclasse que não existe dá o mesmo resultado. */
async function semHas(page: Page): Promise<() => number> {
  let trocadas = 0;
  await page.route(/\.css(\?|$)/, async (rota) => {
    const r = await rota.fetch(), css = await r.text();
    trocadas += css.split(":has(").length - 1;
    await rota.fulfill({ response: r, body: css.replaceAll(":has(", ":sem-has(") });
  });
  return () => trocadas;
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`sem :has(), aparelho ${colorScheme}: tudo escuro e legível no site, no anfitrião e no convidado`, async ({ page }) => {
    test.setTimeout(150_000);
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    const trocadas = await semHas(page);
    const { code, id } = await createViaWizard(page, { title: "Festa sem has" });
    for (const rota of ["/", "/precos", "/entrar", "/eventos", "/criar", `/painel/${id}`, `/painel/${id}/configuracoes`, `/painel/${id}/conteudo`, `/e/${code}`, `/e/${code}/agora`, `/e/${code}/minhas`]) {
      await page.goto(rota);
      await expect(page.locator("h1").first()).toBeVisible();
      await assentar(page);
      const fundo = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim());
      expect(fundo.toUpperCase(), `${rota}: fundo escuro`).toBe("#0B0C0F");
      expect(reprovadas((await medirContraste(page)).medidas).map(descrever), rota).toEqual([]);
    }
    expect(trocadas(), "nenhuma regra com :has() foi interceptada").toBeGreaterThan(0);
  });
}

test("economia de dados: a turma fica nas imagens e o 3D não é baixado", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true, addEventListener() {}, removeEventListener() {} } }));
  const js: string[] = [];
  page.on("request", (r) => { if (r.resourceType() === "script") js.push(r.url()); });
  await page.goto("/", { waitUntil: "load" });
  const palco = page.getByTestId("palco");
  await palco.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await expect(palco).not.toHaveAttribute("data-3d", "true");
  await expect(palco.getByRole("button")).toHaveCount(4);
  expect(await palco.locator("img").evaluateAll((l) => (l as HTMLImageElement[]).every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
  for (const u of js) expect(await (await page.request.get(u)).text(), u).not.toContain("WebGLRenderer");
});

test("nome com emoji e latim estendido, e o nome mais longo: nada cortado, nada vira quadrado", async ({ page }) => {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const curto = "Zoë & Łukasz 🎉 Çağrı", longo = `${"Festa de Maximiliano e Wilhelmina ".repeat(2)}`.trim().slice(0, 60);
  for (const title of [curto, longo]) {
    const { code, id } = await createViaWizard(page, { title });
    for (const rota of ["/eventos", `/painel/${id}`, `/painel/${id}/convite`, `/painel/${id}/configuracoes`, `/e/${code}`, `/e/${code}/agora`]) {
      await page.goto(rota);
      await expect(page.getByText(title).first(), rota).toBeAttached();
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await assentar(page);
        expect([...await rolagemHorizontal(page), ...await textosCortados(page)], `${title}: ${rota} a ${width}px`).toEqual([]);
      }
    }
  }
  // quadrado vazio: o desenho da letra seria o mesmo de um código sem letra
  const quadrados = await page.evaluate((texto) => {
    const h = document.querySelector("h1")!, c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true })!;
    const desenho = (s: string) => { c.width = c.height = 60; x.font = `40px ${getComputedStyle(h).fontFamily}`; x.fillText(s, 4, 46); return x.getImageData(0, 0, 60, 60).data.join(); };
    const vazio = desenho("\u{10FFFD}");
    return [...new Set(texto)].filter((s) => s.trim() && desenho(s) === vazio);
  }, curto);
  expect(quadrados).toEqual([]);
});

test("app de verdade: sem rolagem lateral de 320 a 1440 px, alvos de 44 px e nenhum botão coberto, também sem conteúdo", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.goto("/criar");
  await seedHost(page, "Emy");
  const problemas: string[] = [];
  const conferir = async (rotas: string[]) => {
    for (const rota of rotas) {
      await page.goto(rota);
      await expect(page.locator("h1").first(), rota).toBeVisible();
      // as abas do painel no computador são uma faixa que rola para o lado de propósito, com sombra: quem confere é painel-mobile-layout.spec.ts
      await page.addStyleTag({ content: ".pf-tabs { visibility: hidden; overflow: clip !important; }" });
      for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1440, 900]]) {
        await page.setViewportSize({ width, height });
        await assentar(page);
        const achados = [...await rolagemHorizontal(page), ...await textosCortados(page), ...await controlesCobertos(page), ...(width < 768 ? (await alvosPequenos(page)).filter((a) => !a.includes("Entrar como outra pessoa")) : [])] /* esse botão é invisível e só existe para os testes trocarem de pessoa */;
        problemas.push(...achados.map((a) => `${rota.replace(/[A-Z0-9]{8}|[0-9a-f-]{36}/, "*")} ${width}px: ${a}`));
      }
    }
  };
  await conferir(["/eventos", "/eventos/revelados", "/eventos/voce"]); // conta sem nenhuma câmera
  const { code, id } = await createViaWizard(page, { title: "Bordas" });
  await conferir(["/eventos", ...["", "/conteudo", "/convidados", "/momentos", "/configuracoes", "/convites", "/aviso", "/moderacao", "/downloads", "/plano"].map((r) => `/painel/${id}${r}`)]);
  await switchPerson(page, code, "Bia");
  await conferir(["agora", "minhas", "programacao", "voce"].map((r) => `/e/${code}/${r}`));
  expect(problemas).toEqual([]);
});

test("instalar no celular: nome, atalhos e ícones do manifesto respondem", async ({ page }) => {
  await page.goto("/");
  const href = await page.locator("link[rel=manifest]").getAttribute("href");
  const m = await (await page.request.get(href!)).json() as { name: string; short_name: string; shortcuts?: { url: string }[]; icons: { src: string; sizes: string }[] };
  expect(m.name).toMatch(/revela/i);
  for (const { src } of m.icons) {
    const r = await page.request.get(src);
    expect(r.status(), src).toBe(200);
    expect(r.headers()["content-type"], src).toMatch(/^image\//);
  }
  for (const { url } of m.shortcuts ?? []) expect((await page.request.get(url)).status(), url).toBe(200);
  expect((await page.request.get((await page.locator("link[rel=apple-touch-icon]").first().getAttribute("href"))!)).status()).toBe(200);
});
