import { expect, test, type Page } from "@playwright/test";
import { createViaWizard, postViaFile, switchPerson } from "./helpers";

/** Nova marca, fase 3: antes da revelação o convidado nunca recebe foto do álbum, nem desenhada nem pedida, nem a própria. */
// a câmera falsa do Chromium evita que o pedido de permissão entre na frente da foto escolhida do aparelho
test.use({ permissions: ["camera"], launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } });
const MIN = 60_000;
const DA_MARCA = /\/(revela|pwa|brand|icons?|_next|fonts)\/|\/(favicon|icon|apple-icon|manifest)/;

/** Conta toda foto que sai do armazenamento (blob: vira URL só para ser mostrada) e todo pedido de imagem que não é arte da marca. */
async function vigia(page: Page) {
  const pedidos: string[] = [];
  page.on("request", (r) => { if (r.resourceType() === "image" && !r.url().startsWith("data:") && !DA_MARCA.test(r.url())) pedidos.push(r.url()); });
  await page.addInitScript(() => {
    const w = window as unknown as { __fotos: string[] };
    w.__fotos = [];
    const criar = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (o: Blob | MediaSource) => { if (o instanceof Blob && o.type.startsWith("image/")) w.__fotos.push(o.type); return criar(o); };
  });
  return { pedidos, fotos: () => page.evaluate(() => (window as unknown as { __fotos: string[] }).__fotos) };
}

test("antes da revelação nenhuma tela do convidado mostra ou pede foto do álbum; depois as fotos chegam", async ({ page, context }) => {
  test.setTimeout(150_000);
  const t0 = Date.now();
  const d = new Date(t0 + 20 * MIN);
  await page.clock.install({ time: t0 });
  const { code } = await createViaWizard(page, { title: "Guardada", reveal: { date: d.toISOString().slice(0, 10), time: d.toISOString().slice(11, 16), tz: "UTC" } });
  await switchPerson(page, code, "Ana");
  await postViaFile(page, code);

  // página nova: nada do que a tela de envio mostrou (a foto recém-tirada) entra na conta
  const nova = await context.newPage();
  await nova.clock.install({ time: t0 });
  const conta = await vigia(nova);
  for (const tela of ["agora", "minhas", "minhas?aba=festa", "explorar", "voce", "rolo", "programacao"]) {
    await nova.goto(`/e/${code}/${tela}`);
    await expect(nova.locator("[data-fase='guardada']").first()).toBeVisible();
    await expect(nova.locator("[aria-busy='true']")).toHaveCount(0);
    await nova.waitForTimeout(400);
    const imgs = await nova.locator("img").evaluateAll((l) => (l as HTMLImageElement[]).map((i) => i.currentSrc || i.src));
    expect(imgs.filter((s) => !DA_MARCA.test(s)), tela).toEqual([]);
    await expect(nova.locator(".quadro-guardado :is(img, picture, canvas)"), tela).toHaveCount(0);
    expect(await conta.fotos(), `${tela}: foto lida antes da hora`).toEqual([]);
  }
  expect(conta.pedidos).toEqual([]);

  await nova.goto(`/e/${code}/minhas`);
  await expect(nova.getByRole("img", { name: /^Pose 1\b.*guardada$/ })).toBeVisible();

  // o vigia funciona: na hora da revelação as mesmas contas deixam de ser zero
  await nova.clock.fastForward("21:00");
  await nova.goto(`/e/${code}/agora`);
  await expect(nova.locator("article.cv-post .cv-print img").first()).toBeVisible();
  expect((await conta.fotos()).length).toBeGreaterThan(0);
});
