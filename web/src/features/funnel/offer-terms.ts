/**
 * Termos da oferta do funil (plano `ate50`, só de oferta). Espelham as migrations 20261218000100_funil_quiz.sql e
 * 20261218000200_precos_novos.sql. Módulo puro (sem cliente do Supabase) para a home, renderizada no servidor, poder citar o preço.
 * A página da oferta e o checkout sempre usam o preço que vem do servidor; isto é só o texto de chamada e o modo local.
 */
export const OFFER_MINUTES = 30;
export const OFFER_FALLBACK = { planCode: "ate50", priceCents: 990, maxGuests: 50, maxShots: 36 } as const;
