import { expect, test } from "@playwright/test";
import { createViaWizard } from "./helpers";

/** "QR para as mesas" no quadro do painel: a placa inteira abaixo do cabeçalho, dentro da largura, e o botão de baixar sempre à vista. */
const SIZES: [number, number][] = [[390, 844], [360, 640], [768, 1024], [1024, 768], [1280, 800], [800, 1280]];
test("QR para as mesas: placa abaixo do título, sem corte, e botão de baixar livre, em celular e tablet", async ({ page }) => {
  const { id } = await createViaWizard(page, { title: "Teste Emy e Igor" });
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`/painel/${id}/qr`);
    const placa = page.locator(".placa-previa canvas");
    await expect(placa).toBeVisible();
    const p = (await placa.boundingBox())!, topo = (await page.locator(".pf-top").boundingBox())!;
    const onde = `${w}x${h}`;
    expect(p.y, `${onde}: a placa não fica sob o cabeçalho`).toBeGreaterThanOrEqual(topo.y + topo.height);
    expect(p.x, onde).toBeGreaterThanOrEqual(0);
    expect(p.x + p.width, onde).toBeLessThanOrEqual(w + 0.5);
    expect(Math.abs(p.width / p.height - 148 / 210), `${onde}: proporção A5`).toBeLessThan(0.01);
    await expect(page.locator(".pf-foot").getByRole("button", { name: "Baixar a placa" })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), onde).toBe(true);
  }
});
