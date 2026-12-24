import { validapayCheckoutEnabled } from "@/features/billing/checkout-provider";
import { paymentMethods } from "@/features/billing/payment-methods";

/** Resposta de "O pagamento é seguro?". Página pública não sabe se o cartão está ligado no Master: com a ValidaPay, promete só Pix. */
export function publicPaymentMethod(): string {
  return validapayCheckoutEnabled()
    ? `com ${paymentMethods()}, sem sair do Revela`
    : `com ${paymentMethods(true)}, conforme disponível no Mercado Pago, e os dados do cartão não passam pelo Revela`;
}
