import { expect, test, type Page } from "@playwright/test";
import { createViaWizard, type RevealOpt } from "./helpers";

// Convite A5 do painel (17k): a placa com o nome da festa em destaque (os downloads ficam em qr-download.spec.ts).

async function abrir(page: Page, title: string, reveal: RevealOpt = "desligada") {
  const { id } = await createViaWizard(page, { title, reveal, shots: "10" });
  await page.goto(`/painel/${id}/convite`);
  await expect(page.getByLabel("Frase grande")).toHaveValue(title.slice(0, 60));
}

test("revelação programada aparece por extenso no fuso do evento", async ({ page }) => {
  await abrir(page, "Bodas", { date: "2030-11-23", time: "22:00", tz: "America/Cuiaba" });
  await expect(page.getByLabel("Instrução para o convidado")).toHaveValue("Aponte a câmera do celular. As fotos aparecem para todos no sábado, 23 de novembro, às 22h.");
});

test("celular 360 px: baixar o convite visível e sem rolagem lateral", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await abrir(page, "Festa");
  const b = page.getByRole("button", { name: "Baixar o convite" });
  await expect(b).toBeInViewport({ ratio: 1 });
  expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
