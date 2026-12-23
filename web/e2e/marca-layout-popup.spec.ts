import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { abrir, test } from "./marca/pagina";
import { TELAS } from "./marca/telas";

/** Popup de oferta: o que a matriz (contraste, corte, alvo, larguras e letra a 200%) não vê. */
const CASOS = TELAS.filter((t) => t.id.startsWith("Popup-oferta"));

test("a matriz tem os três casos do popup", () => expect(CASOS).toHaveLength(3));

for (const tela of CASOS) {
  test(`popup: ${tela.id} passa no axe, claro e escuro`, async ({ tela: page }) => {
    for (const tema of tela.temas) {
      await abrir(page, tela, { tema });
      const { violations } = await new AxeBuilder({ page }).include("[role=dialog]").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(violations.map((v) => `${tema}: ${v.id} ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
    }
  });

  test(`popup: ${tela.id} mantém os dois botões à vista em tela baixa, também depois de rolar`, async ({ tela: page }) => {
    for (const [largura, altura] of [[320, 568], [390, 664], [844, 390]]) {
      await abrir(page, tela, { largura, altura });
      const folha = page.getByRole("dialog"), [um, dois] = [folha.locator(".rv-btn").nth(0), folha.locator(".rv-btn").nth(1)];
      for (const fim of [false, true]) {
        await folha.evaluate((e, fim) => { e.scrollTop = fim ? e.scrollHeight : 0; }, fim);
        await expect(um, `${largura}×${altura}`).toBeInViewport({ ratio: 1 });
        await expect(dois, `${largura}×${altura}`).toBeInViewport({ ratio: 1 });
      }
      expect((await um.boundingBox())!.height).toBeGreaterThanOrEqual(56);
      expect((await dois.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    }
  });
}

test("popup: Tab não sai da folha e Esc fecha, devolvendo o voltar do navegador", async ({ tela: page }) => {
  await page.goto("about:blank"); // a página é reaproveitada: recarregar o mesmo endereço guardaria o `mmSheet` do teste anterior
  await abrir(page, CASOS[0]);
  const folha = page.getByRole("dialog");
  await expect(folha.getByRole("button", { name: "Fechar" })).toBeFocused();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect(folha.getByRole("button", { name: "Fechar" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(folha).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (history.state as { mmSheet?: boolean } | null)?.mmSheet ?? false)).toBe(false);
});
