import { expect } from "@playwright/test";
import { descrever, medirContraste, naoMedidas, reprovadas } from "./marca/contraste";
import { abrir, test } from "./marca/pagina";
import { TELAS } from "./marca/telas";

/** A abertura do app instalado é só o símbolo (fase 6): sem texto para medir, confere que o símbolo está lá, com nome para o leitor de tela. */
const SO_SIMBOLO = ["Abertura-splash"];

/** Aceite 1 da especificação: nenhum texto abaixo de 4,5:1 (3:1 no grande) nas telas da matriz, em cada tema que a tela usa. O site também é visto no computador. */
for (const tela of TELAS) for (const tema of tela.temas) for (const largura of tela.superficie === "site" ? [390, 1440] : [390]) {
  test(`contraste: ${tela.id} (${tema}, ${largura}px)`, async ({ tela: page }, info) => {
    await abrir(page, tela, { tema, largura, altura: largura === 390 ? 844 : 900 });
    const { medidas, semMedida } = await medirContraste(page);
    const aceitas = semMedida.filter((s) => s.aceito);
    if (aceitas.length) info.annotations.push({ type: "sem medida", description: aceitas.map((s) => `${s.texto} (${s.motivo})`).join(" | ") });
    const falhas = [...reprovadas(medidas).map(descrever), ...naoMedidas(semMedida)];
    if (falhas.length) await info.attach("tela", { body: await page.screenshot({ type: "jpeg", quality: 80 }), contentType: "image/jpeg" });
    if (SO_SIMBOLO.includes(tela.id)) {
      expect(medidas, "apareceu texto: tire a tela de SO_SIMBOLO").toEqual([]);
      await expect(page.getByRole("img", { name: "Revela" })).toBeVisible();
    } else expect(medidas.length, "nenhum texto medido").toBeGreaterThan(0);
    expect(falhas).toEqual([]);
  });
}
