"use client";

/**
 * Presente de boas-vindas (régua de ofertas, item 1, aprovado em 16/12/2026): quem fica no grátis vê, na tela, o preço de presente (R$ 19,90 no de 150, R$ 35,90 no de 300)
 * por 72 h. Sem WhatsApp. `claim` (tela "Câmera pronta") cria o presente; `show` (painel) só mostra enquanto vale.
 * Preço e prazo vêm do servidor; a cotação do checkout aplica o mesmo desconto.
 */
import { useEffect, useState } from "react";
import { Button } from "@/components/revela/Button";
import { backendMode } from "@/lib/supabase/env";
import { claimWelcomeOffer, upgradeOffer, type UpgradeOffer } from "./api";

const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const prazo = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", "").replace(/, /, " às ");

export function WelcomeOfferCard({ eventId, offer }: { eventId: string; offer: UpgradeOffer }) {
  const href = `/painel/${encodeURIComponent(eventId)}/plano?plano=ate150&utm_source=app&utm_medium=presente&utm_campaign=boas_vindas`;
  return (
    <section className="app-card app-card--borda stack presente-card" aria-labelledby="presente-titulo" data-testid="presente-boas-vindas">
      <p className="presente-over">{offer.kind === "proximo" ? "Desconto de quem voltou" : "Presente de boas-vindas"}</p>
      <h2 id="presente-titulo" className="titulo-card">
        {offer.listCents && offer.amountCents
          ? <>Até 150 convidados por {brl(offer.amountCents)}<span className="presente-de"> em vez de {brl(offer.listCents)}</span></>
          : <>{offer.percent}% de desconto para liberar mais convidados</>}
      </h2>
      <p className="app-p app-muted">Seu evento está no grátis, com 10 convidados. Se a festa for maior, o desconto vale até {prazo(offer.expiresAt)}.</p>
      <Button href={href} variant="secundario" block>Ver o plano com desconto</Button>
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
