/** Plano vendido na página `/oferta` (`ate50`), só para o modo local. Na nuvem o preço vem sempre do servidor. */
export const OFFER_FALLBACK = { planCode: "ate50", priceCents: 990, maxGuests: 50, maxShots: 36 } as const;
