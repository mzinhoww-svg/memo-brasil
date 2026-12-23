import { siteOrigin } from "@/lib/site";
import { WIDE_IMAGE } from "@/features/share/previews";
import { FAQ } from "./faq";
import { Duvidas } from "./nova/Duvidas";
import { Festa } from "./nova/Festa";
import { Fim } from "./nova/Fim";
import { Planos } from "./nova/Planos";
import { TurmaComNome } from "./nova/TurmaComNome";
import type { Tier } from "./pricing";

/** Dados estruturados (Google): organização, produto com as faixas pagas em reais e as dúvidas frequentes. */
function jsonLd(tiers: Tier[]) {
  const origin = siteOrigin();
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${origin}/#site`, name: "Revela", url: `${origin}/`, inLanguage: "pt-BR", publisher: { "@id": `${origin}/#org` } },
      { "@type": "Organization", "@id": `${origin}/#org`, name: "Revela", url: `${origin}/`, logo: `${origin}/revela/logos/revela-simbolo.svg` },
      {
        "@type": "Product",
        name: "Revela: câmera descartável coletiva para casamentos",
        description: "Os convidados fotografam pelo celular, sem app, e as fotos se revelam juntas na hora marcada.",
        image: `${origin}${WIDE_IMAGE.url}`,
        brand: { "@type": "Brand", name: "Revela" },
        offers: tiers.filter((t) => t.priceCents > 0).map((t) => ({
          "@type": "Offer", name: t.label, price: (t.priceCents / 100).toFixed(2), priceCurrency: "BRL", url: `${origin}/precos`, availability: "https://schema.org/InStock",
        })),
      },
      { "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
}

/** Seções da home abaixo do topo, no HTML do servidor (o que o Google lê). */
export function Landing({ tiers }: { tiers: Tier[] }) {
  return (
    <>
      <TurmaComNome />
      <Festa />
      <Planos tiers={tiers} />
      <Duvidas />
      <Fim />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(tiers)).replace(/</g, "\\u003c") }} />
    </>
  );
}
