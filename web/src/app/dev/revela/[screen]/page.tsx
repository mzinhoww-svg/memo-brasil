import type { ComponentType } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Superficie } from "@/components/revela/Superficie";
import { WelcomeOfferCard } from "@/features/billing/WelcomeOffer";
import { devToolsEnabled } from "@/lib/dev-tools";
import { COMPONENTS } from "@/revela/screens";
import { SCREENS } from "@/revela/registry";
import { superficieDaTela } from "@/revela/superficie-da-tela";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Comparação com a referência: cada tela com os dados do desenho (fixture), no quadro do aparelho. Só no build de desenvolvimento. */
export default async function DevRevelaScreen({ params, searchParams }: { params: Promise<{ screen: string }>; searchParams: Promise<{ caso?: string }> }) {
  if (!devToolsEnabled() || process.env.VERCEL_ENV === "production") notFound();
  const { screen } = await params;
  const C = COMPONENTS[screen] as ComponentType<Record<string, unknown>> | undefined;
  if (!C) notFound();
  const meta = SCREENS.find((s) => s.html === screen);
  // a oferta depende do servidor: aqui entra pronta, para a tela ser vista como o anfitrião novo a vê
  const props = screen === "Camera-pronta" ? { name: "Festa de Aurimar", offer: <WelcomeOfferCard eventId="exemplo" offer={{ percent: 33, kind: "boas_vindas", listCents: 2990, amountCents: 1990, expiresAt: "2027-03-17T15:00:00Z" }} /> }
    : screen === "Popup-oferta" ? { caso: (await searchParams).caso } : {};
  const tela = <div className="dev-frame" data-screen={meta?.id}><C {...props} /></div>;
  const tipo = superficieDaTela(screen);
  return tipo ? <Superficie tipo={tipo}>{tela}</Superficie> : tela;
}
