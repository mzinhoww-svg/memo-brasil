import { WhatsappLogo } from "@/components/revela/WhatsappLogo";
import Link from "next/link";
import { OFFER_FALLBACK, OFFER_MINUTES } from "@/features/funnel/offer-terms";
import { salesContactHref } from "@/lib/contact";
import type { Tier } from "../pricing";
import { Calculadora } from "./Calculadora";
import { montarFaixas, OFERTA_HREF, OFERTA_PRECO } from "./faixas";

/** Preços: tudo vem do catálogo recebido e da oferta de `offer-terms.ts`; aqui não há valor escrito. */
export function Planos({ tiers }: { tiers: Tier[] }) {
  const faixas = montarFaixas(tiers), destaque = tiers.find((t) => t.highlighted)?.maxGuests ?? OFFER_FALLBACK.maxGuests;
  const semTeto = tiers.some((t) => t.maxGuests === null), maior = Math.max(OFFER_FALLBACK.maxGuests, ...tiers.map((t) => t.maxGuests ?? 0));
  return (
    <section id="precos" className="nv nv-sec nv-preco" aria-labelledby="nv-precos">
      <div className="nv-larg">
        <div className="nv-cab">
          <h2 id="nv-precos" className="nv-h2">Quantos convidados vão à festa?</h2>
          <p>Pagamento único, sem assinatura. Até 36 poses por convidado e download de todas as fotos.</p>
        </div>
        {/* começa perto do teto do plano em destaque, que é o tamanho mais comum de festa */}
        <Calculadora faixas={faixas} inicial={Math.round((destaque * 0.8) / 5) * 5} />
        <div className="nv-extras">
          <div id="oferta" role="region" aria-labelledby="nv-oferta">
            <div>
              <h3 id="nv-oferta">Festa de até {OFFER_FALLBACK.maxGuests} convidados? {OFERTA_PRECO} no Pix.</h3>
              <p>A câmera completa, com {OFFER_FALLBACK.maxShots} poses por convidado. A oferta vale {OFFER_MINUTES} minutos a partir do momento em que você abre. Se a festa crescer, você muda de faixa e paga só a diferença.</p>
            </div>
            <Link href={OFERTA_HREF} prefetch={false} className="rv-btn rv-btn--primary" data-cta>Ver a oferta de {OFERTA_PRECO}</Link>
          </div>
          <div>
            <div>
              <h3>{semTeto ? "Festa fora do comum?" : `Mais de ${maior} convidados?`}</h3>
              <p>{semTeto ? "Conte como é a festa e a gente responde." : "O preço é sob medida. Conte como é a festa e a gente responde."}</p>
            </div>
            <a className="rv-btn rv-btn--whatsapp" data-cta href={salesContactHref()} target="_blank" rel="noopener noreferrer"><WhatsappLogo />Falar no WhatsApp</a>
          </div>
        </div>
      </div>
    </section>
  );
}
