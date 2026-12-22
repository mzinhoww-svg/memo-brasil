import { expect } from "@playwright/test";
import { alvosPequenos, controlesCobertos, obturadorApertado, rolagemHorizontal, textosCortados } from "./marca/corte";
import { abrir, assentar, test } from "./marca/pagina";
import { TELAS } from "./marca/telas";

const TAMANHOS = [[320, 640], [360, 740], [390, 844], [768, 1024], [1440, 900]] as const;

/** Controles cobertos de propósito, e por quem: "nome" coberto por outro elemento é falha. */
const COBERTOS: Record<string, { nome: string; por: RegExp }[]> = {
  "Convidado-consentimento": [{ nome: "Tirar foto", por: /^(button\.go|div\.rv-notice)/ }],
  "Convidado-permissao": [{ nome: "Tirar foto", por: /^(button\.go|div\.rv-notice)/ }],
};
const deProposito = (tela: string, achado: string) => COBERTOS[tela]?.some(({ nome, por }) => {
  const inicio = `"${nome}" coberto por `;
  return achado.startsWith(inicio) && por.test(achado.slice(inicio.length));
}) ?? false;

/** Alvos com menos de 44 px aceitos, e por quê. Ao acrescentar um, diga o motivo. */
const PEQUENOS: Record<string, string[]> = {
  "Painel-excluir": ["Voltar"], // botão da tela de trás: a 320 x 640 a folha aberta cobre 2 px dele
};
const aceito = (tela: string, achado: string) => PEQUENOS[tela]?.some((nome) => achado.startsWith(`alvo pequeno: "${nome}" `)) ?? false;

/** Aceite 4 da especificação e "Texto a 200%" dos casos de borda. O texto cresce pela letra base, como no ajuste do aparelho: as medidas são em rem. */
for (const tela of TELAS) {
  test(`layout: ${tela.id}`, async ({ tela: page }) => {
    const problemas: string[] = [];
    const conferir = async (onde: string) => {
      const achados = [...await rolagemHorizontal(page), ...await textosCortados(page), ...(await controlesCobertos(page)).filter((c) => !deProposito(tela.id, c)), ...await obturadorApertado(page)];
      problemas.push(...achados.map((a) => `${onde}: ${a}`));
    };
    await abrir(page, tela);
    for (const [width, height] of TAMANHOS) {
      await page.setViewportSize({ width, height });
      await assentar(page);
      await conferir(`${width}px`);
      if (width < 768) problemas.push(...(await alvosPequenos(page)).filter((a) => !aceito(tela.id, a)).map((a) => `${width}px: ${a}`));
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await assentar(page);
    await conferir("texto a 200%");
    expect(problemas).toEqual([]);
  });
}
