"use client";

/**
 * Presente de boas-vindas (régua de ofertas, item 1, aprovado em 16/12/2026): quem fica no grátis vê, na tela, o preço de presente (R$ 19,90 no de 150, R$ 35,90 no de 300)
 * por 72 h. Sem WhatsApp. `claim` (tela "Câmera pronta") cria o presente; `show` (painel) só mostra enquanto vale.
 * Preço e prazo vêm do servidor; a cotação do checkout aplica o mesmo desconto.
 */
import { useEffect, useState } from "react";
import { Button } from "@/components/revela/Button";
import { backendMode } from "@/lib/supabase/env";
import { validapayCheckoutEnabled } from "./checkout-provider";
import { claimWelcomeOffer, upgradeOffer, type UpgradeOffer } from "./api";

const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const prazo = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", "").replace(/, /, " às ");

/** Um toque: o pagamento já abre com o plano da oferta. Sem o pagamento dentro do app, cai na escolha do plano. */
function hrefDaOferta(eventId: string): string {
  const base = `/painel/${encodeURIComponent(eventId)}`;
  const utm = "utm_source=app&utm_medium=presente&utm_campaign=boas_vindas";
  return validapayCheckoutEnabled() ? `${base}/checkout-validapay?plano=ate150&de=presente&${utm}` : `${base}/plano?plano=ate150&${utm}`;
}

export function WelcomeOfferCard({ eventId, offer }: { eventId: string; offer: UpgradeOffer }) {
  const preco = offer.listCents && offer.amountCents ? { de: brl(offer.listCents), por: brl(offer.amountCents) } : null;
  return (
    <section className="oferta" aria-labelledby="presente-titulo" data-testid="presente-boas-vindas">
      <h2 id="presente-titulo">{offer.kind === "proximo" ? "Desconto de quem voltou" : "Presente por criar a câmera"}</h2>
      {preco
        ? <p className="oferta__preco"><strong>{preco.por}</strong> <s><span className="rv-sr-only">em vez de </span>{preco.de}</s></p>
        : <p className="oferta__preco"><strong>{offer.percent}% de desconto</strong></p>}
      <p className="oferta__texto">Até 150 convidados. No grátis cabem 10. Vale até {prazo(offer.expiresAt)}.</p>
      <Button href={hrefDaOferta(eventId)} block>Quero 150 convidados</Button>
    </section>
  );
}

/** `claim`: cria (uma vez) e mostra. `show`: mostra o presente que ainda vale. Some quando não há presente. */
export function WelcomeOffer({ eventId, mode, load }: { eventId: string; mode: "claim" | "show"; load?: (eventId: string) => Promise<UpgradeOffer | null> }) {
  const [offer, setOffer] = useState<UpgradeOffer | null>(null);
  useEffect(() => {
    if (!load && backendMode() !== "supabase") return;
    let live = true;
    const fn = load ?? (mode === "claim" ? claimWelcomeOffer : upgradeOffer);
    fn(eventId).then((o) => {
      if (live && o && o.kind !== "limite" && new Date(o.expiresAt).getTime() > Date.now()) setOffer(o);
    }, () => undefined);
    return () => { live = false; };
  }, [eventId, mode, load]);
  return offer ? <WelcomeOfferCard eventId={eventId} offer={offer} /> : null;
}
