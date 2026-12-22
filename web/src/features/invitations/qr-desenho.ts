/** Geometria do QR, sem a biblioteca que o calcula: serve à prévia na tela e ao arquivo baixado. */

/** Margem de silêncio, em módulos (mínimo da norma ISO/IEC 18004). */
export const QR_QUIET = 4;

/**
 * Lado do quadro branco que leva o símbolo, em módulos: ímpar, para ficar centrado, e perto de 24% do QR.
 * Cobre menos de 7% da área; a correção H recupera até 30%. Nunca usar com nível menor que H.
 */
export const vaoDoSimbolo = (modulos: number): number => 2 * Math.floor(modulos * 0.12) + 1;

/** Traçado único dos módulos escuros, já com a margem de silêncio, em unidades de módulo. */
export function qrTracado(matriz: boolean[][]): string {
  let d = "";
  matriz.forEach((linha, l) => {
    let c = 0;
    while (c < linha.length) {
      if (!linha[c]) { c++; continue; }
      let fim = c;
      while (fim + 1 < linha.length && linha[fim + 1]) fim++;
      d += `M${c + QR_QUIET} ${l + QR_QUIET}h${fim - c + 1}v1h-${fim - c + 1}z`;
      c = fim + 1;
    }
  });
  return d;
}
