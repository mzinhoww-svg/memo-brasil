/** Escolhe singular (n === 1) ou plural. Zero e os demais usam o plural, como no português do Brasil. */
export const plural = (n: number, singular: string, plural: string): string => (n === 1 ? singular : plural);

/** "Sua foto está guardada", "Suas 3 fotos estão guardadas", "Você não tirou nenhuma foto": quem fala com a pessoa sobre as próprias fotos. */
export const suasFotos = (n: number, uma: string, varias: string): string =>
  n === 0 ? "Você não tirou nenhuma foto." : n === 1 ? `Sua foto ${uma}` : `Suas ${n.toLocaleString("pt-BR")} fotos ${varias}`;
