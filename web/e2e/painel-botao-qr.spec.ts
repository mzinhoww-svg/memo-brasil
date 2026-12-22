import { expect, test } from "@playwright/test";

/** A4 da auditoria: no Convite A5 e no QR para as mesas, o botão de baixar fica inteiro no rodapé fixo e não cobre o convite. */
for (const vp of [{ width: 360, height: 640 }, { width: 390, height: 844 }]) {
  test(`botão do QR inteiro e fora do convite em ${vp.width}×${vp.height}`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize(vp);
    await page.goto("/dev/seed");
    await page.waitForURL(/\/e\/[A-Z0-9]{8}\/agora/);
    const id = await page.evaluate(async () => {
      const db: IDBDatabase = await new Promise((res) => { const r = indexedDB.open("memoriesmt"); r.onsuccess = () => res(r.result); });
      const all: { id: string }[] = await new Promise((res) => { const r = db.transaction("events").objectStore("events").getAll(); r.onsuccess = () => res(r.result); });
      return all[0].id;
    });
    for (const rota of ["/convite", "/qr"]) {
      await page.goto(`/painel/${id}${rota}`);
      const btn = page.locator(".pf-foot").getByRole("button", { name: /^Baixar (o convite|a placa)$/ });
      await expect(btn).toBeVisible();
      const box = (await btn.boundingBox())!;
      expect(box.height, `altura do botão em ${rota}`).toBeGreaterThanOrEqual(44);
      expect(box.y + box.height, `botão cortado em ${rota}`).toBeLessThanOrEqual(vp.height + 1);
      if (rota === "/convite") {
        const a5 = (await page.locator(".placa-previa canvas").boundingBox())!;
        const top = (await page.locator(".pf-top").boundingBox())!;
        expect(a5.y, "convite começa sob o cabeçalho").toBeGreaterThanOrEqual(top.y + top.height - 1);
      }
    }
  });
}
