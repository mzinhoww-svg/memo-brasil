import type { ReactNode } from "react";
import { PainelShell } from "./PainelShell";
import { Superficie } from "@/components/revela/Superficie";
import { BARRA } from "@/lib/barra-sistema";
import { appPreview } from "@/features/share/previews";

export const metadata = appPreview("Painel do evento", "QR, convidados, fotos e plano do seu evento no Revela.");

// O painel é todo cliente (dados no navegador): a casca é igual para qualquer evento. Gerar sob demanda e guardar
// deixa o prefetch do <Link> trazer a página inteira, sem esperar a função a cada troca de seção.
export function generateStaticParams(): { id: string }[] {
  return [];
}
export const dynamicParams = true;

export const viewport = BARRA.anfitriao;

/** Painel do anfitrião: camada de servidor (estática) sobre a casca cliente. */
export default function PainelLayout({ children }: { children: ReactNode }) {
  return <Superficie tipo="anfitriao"><PainelShell>{children}</PainelShell></Superficie>;
}
