import { expect, test, type Page } from "@playwright/test";

/** O anfitrião segue o tema do aparelho: fundo, barra do navegador e campos, na abertura e quando o tema muda com a página aberta. */
const ROTAS = ["/eventos", "/entrar", "/entrar/anfitriao", "/criar", "/conta/excluir", "/painel/nao-existe"];
const FUNDO = { light: "rgb(236, 238, 241)", dark: "rgb(11, 12, 15)" };
type Esquema = keyof typeof FUNDO;

/** `theme-color` que vale para o esquema atual (o navegador usa a primeira meta cujo `media` casa). */
const barra = (page: Page) => page.evaluate(() => {
  const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
  const cor = metas.find((m) => !m.media || matchMedia(m.media).matches)?.content ?? "";
  const d = document.createElement("i");
  d.style.color = cor;
  document.body.append(d);
  const rgb = getComputedStyle(d).color;
  d.remove();
  return rgb;
});
const fundo = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const esquema = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);

async function conferir(page: Page, tema: Esquema) {
  await expect.poll(() => fundo(page)).toBe(FUNDO[tema]);
  expect(await barra(page)).toBe(FUNDO[tema]);
  expect(await esquema(page)).toBe(tema); // calendário, hora e teclado nativos acompanham
}

for (const rota of ROTAS) {
  test(`tema do aparelho: ${rota}`, async ({ page }) => {
    for (const [abre, troca] of [["light", "dark"], ["dark", "light"]] as const) {
      await page.emulateMedia({ colorScheme: abre });
      await page.goto(rota);
      await conferir(page, abre);
      await page.emulateMedia({ colorScheme: troca });
      await conferir(page, troca);
    }
  });
}

test("campo do código e campo de texto: letra e fundo do tema", async ({ page }) => {
  for (const tema of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: tema });
    for (const [rota, seletor] of [["/entrar#codigo", ".otp span"], ["/dev/revela/Painel-excluir", ".rv-field"]]) {
      await page.goto(rota);
      const campo = page.locator(seletor).first();
      await expect(campo).toBeVisible();
      const luz = await campo.evaluate((e) => {
        const soma = (c: string) => (c.match(/\d+/g) ?? []).slice(0, 3).reduce((a, n) => a + Number(n), 0) / 3;
        const s = getComputedStyle(e);
        return { fundo: soma(s.backgroundColor), letra: soma(s.color) };
      });
      expect(luz.fundo > luz.letra, `${rota} em ${tema}`).toBe(tema === "light");
    }
  }
});

test("/entrar#codigo destaca o campo do convite", async ({ page }) => {
  await page.goto("/entrar#codigo");
  await expect(page.locator("#codigo")).toHaveClass(/otp--destaque/);
  await expect(page.getByLabel("Código do convite")).toBeFocused();
  await page.goto("/entrar/anfitriao");
  await page.goto("/entrar");
  await expect(page.locator("#codigo")).not.toHaveClass(/otp--destaque/);
});
