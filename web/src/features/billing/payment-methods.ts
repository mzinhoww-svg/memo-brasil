/** Formas de pagamento que uma tela pode prometer. Sem saber se `validapay_card` está ligada, a resposta certa é só Pix. */
export const paymentMethods = (cardEnabled = false): string => (cardEnabled ? "Pix ou cartão" : "Pix");
