import type { Metadata } from "next";
import { Superficie } from "@/components/revela/Superficie";
import { metadadosCorrigidos, PaginaCorrigida } from "@/features/blog/pagina";
import { HomeHero } from "@/features/home/HomeHero";
import { Landing, landingJsonLd } from "@/features/marketing/Landing";
import { loadPublicTiers } from "@/features/marketing/pricing";
import { WIDE_IMAGE } from "@/features/share/previews";
import { BARRA } from "@/lib/barra-sistema";

const DESCRIPTION = "Os convidados fotografam pelo celular, sem app, e as fotos se revelam juntas na hora marcada. Grátis até 10 convidados; até 150 por R$ 29,90.";

const METADADOS: Metadata = {
  title: { absolute: "Fotos do casamento tiradas pelos convidados | Revela" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "pt_BR", siteName: "Revela", title: "Fotos do casamento tiradas pelos convidados", description: DESCRIPTION, url: "/", images: [WIDE_IMAGE] },
};

export const generateMetadata = () => metadadosCorrigidos("/", METADADOS);

export const viewport = BARRA.site;

/** Catálogo público relido a cada hora (preços na página que o Google indexa). */
export const revalidate = 3600;

/** Home: o topo do app (entrada do anfitrião) e, abaixo, as seções de texto renderizadas no servidor. */
export default async function Home() {
  const tiers = await loadPublicTiers();
  return (
    <Superficie tipo="site">
      <PaginaCorrigida caminho="/" jsonLd={landingJsonLd(tiers)}>
        <main>
          <HomeHero gratisAte={tiers.find((t) => t.priceCents === 0)?.maxGuests} />
          <Landing tiers={tiers} />
        </main>
      </PaginaCorrigida>
    </Superficie>
  );
}
