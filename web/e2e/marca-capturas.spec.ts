import path from "node:path";
import { abrir, assentar, test } from "./marca/pagina";
import { TELAS } from "./marca/telas";

/** Capturas para comparar antes e depois: MARCA_CAPTURAS=<pasta>. Site em 390 e 1440 px; as outras telas são do celular. */
const PASTA = process.env.MARCA_CAPTURAS;
test.skip(!PASTA, "defina MARCA_CAPTURAS com a pasta de destino");

for (const tela of TELAS) for (const tema of tela.temas) for (const largura of tela.superficie === "site" ? [390, 1440] : [390]) {
  test(`captura: ${tela.id} (${tema}, ${largura}px)`, async ({ tela: page }) => {
    await abrir(page, tela, { tema, largura, altura: largura === 390 ? 844 : 900 });
    await page.evaluate(async () => { // imagens que só carregam ao rolar
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { window.scrollTo({ top: y, behavior: "instant" }); await new Promise((ok) => setTimeout(ok, 60)); }
      window.scrollTo({ top: 0, behavior: "instant" });
    });
    await page.waitForLoadState("networkidle");
    await assentar(page);
    await page.screenshot({ path: path.join(PASTA!, `${tela.id}-${tema}-${largura}.jpg`), type: "jpeg", quality: 82, fullPage: true, animations: "disabled" });
  });
}
