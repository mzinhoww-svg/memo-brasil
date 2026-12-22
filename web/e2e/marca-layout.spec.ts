import { expect } from "@playwright/test";
import { controlesCobertos, rolagemHorizontal, textosCortados } from "./marca/corte";
import { abrir, assentar, test } from "./marca/pagina";
import { TELAS } from "./marca/telas";

const TAMANHOS = [[320, 640], [390, 844], [768, 1024], [1440, 900]] as const;

/** Controles cobertos de propósito, em qualquer tamanho. Coberto fora daqui é falha. */
const COBERTOS: Record<string, string[]> = {
  // atrás de folha ou aviso aberto
  "Feed-comentarios": ["Curtir", "Comentar", "Compartilhar", "Baixar"],
  "Feed-denunciar": ["Voltar"],
  "Convidado-consentimento": ["Tirar foto"],
  "Convidado-permissao": ["Tirar foto"],
  // setas do carrossel de planos, só com mouse, ficam sobre o trilho (src/styles/carousel.css)
  "Camera-publicar": ["Grátis, Grátis", "Grande, R$ 349"],
  "Pagamento-trocar-plano": ["Grátis, Grátis", "Grande, R$ 349"],
};

/** Aceite 4 da especificação e "Texto a 200%" dos casos de borda. O texto cresce pela letra base, como no ajuste do aparelho: as medidas são em rem. */
for (const tela of TELAS) {
  test(`layout: ${tela.id}`, async ({ tela: page }) => {
    const problemas: string[] = [];
    const conferir = async (onde: string) => {
      const achados = [...await rolagemHorizontal(page), ...await textosCortados(page), ...(await controlesCobertos(page)).filter((c) => !COBERTOS[tela.id]?.some((nome) => c.startsWith(`"${nome}" coberto por`)))];
      problemas.push(...achados.map((a) => `${onde}: ${a}`));
    };
    await abrir(page, tela);
    for (const [width, height] of TAMANHOS) {
      await page.setViewportSize({ width, height });
      await assentar(page);
      await conferir(`${width}px`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await assentar(page);
    await conferir("texto a 200%");
    expect(problemas).toEqual([]);
  });
}
