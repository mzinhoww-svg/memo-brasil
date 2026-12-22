import { test, expect } from "@playwright/test";

/** Passo 2 do assistente: a prévia escreve o nome digitado ao lado da câmera, sem cortar nem passar da tela. */
for (const [w, h] of [[820, 1180], [390, 844]] as const) {
  test(`passo 2 em ${w}×${h}: prévia inteira com o nome digitado`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/criar");
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: /Próximo|Continuar/ }).click();
    await page.getByLabel("Nome do evento").fill("Festa de Aurimar");
    const box = page.locator(".namepreview");
    await expect(box.locator(".namepreview__nome")).toHaveText("Festa de Aurimar");
    const b = (await box.boundingBox())!;
    const frame = (await page.locator(".wz").boundingBox())!;
    expect(b.x + b.width).toBeLessThanOrEqual(frame.x + frame.width + 1);
  });
}
