import { expect, test, type Page } from "@playwright/test";
import { createViaWizard, switchPerson } from "./helpers";

/** Volta a ser quem criou o evento, no banco local do navegador. */
const voltarAoAnfitriao = (page: Page) => page.evaluate(() => new Promise<void>((ok, falha) => {
  const abrir = indexedDB.open("memoriesmt");
  abrir.onerror = () => falha(abrir.error);
  abrir.onsuccess = () => {
    const db = abrir.result, tx = db.transaction(["meta", "events"], "readwrite");
    const eventos = tx.objectStore("events").getAll(), pessoas = tx.objectStore("meta").get("known");
    pessoas.onsuccess = () => tx.objectStore("meta").put((pessoas.result as { id: string }[]).find((p) => p.id === (eventos.result as { hostId: string }[])[0].hostId), "user");
    tx.oncomplete = () => { db.close(); ok(); };
    tx.onerror = () => falha(tx.error);
  };
}));

test("painel sem ninguém pede uma coisa só, e o cartão some no primeiro convidado", async ({ page }) => {
  const { id, code } = await createViaWizard(page, { title: "Ana e Leo" });
  await page.goto(`/painel/${id}`);
  const mostrar = page.getByRole("link", { name: "Mostrar o QR" });
  await expect(page.getByRole("heading", { name: /^(É hoje!|A festa começou!)$/ })).toBeVisible();
  await expect(page.locator(".rv-btn--primary:visible, .rv-btn--whatsapp:visible")).toHaveCount(1);
  await expect(page.getByText(/plano grátis|Quero 150 convidados/)).toHaveCount(0);
  await switchPerson(page, code, "Rui");
  await voltarAoAnfitriao(page);
  await page.goto(`/painel/${id}`);
  await expect(page.getByRole("heading", { name: "Ana e Leo" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /^(É hoje!|A festa começou!)$/ })).toHaveCount(0);
  await expect(mostrar).toHaveCount(0);
});
