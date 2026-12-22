import type { ReactNode } from "react";
import { Superficie } from "@/components/revela/Superficie";
import { BARRA } from "@/lib/barra-sistema";

// Convite e área do convidado são todos cliente (dados no navegador): a casca é igual para qualquer código.
// Gerar sob demanda e guardar deixa o prefetch do <Link> trazer a página inteira, sem esperar a função a cada aba.
export function generateStaticParams(): { code: string }[] {
  return [];
}
export const dynamicParams = true;

export const viewport = BARRA.convidado;

export default function EventoLayout({ children }: { children: ReactNode }) {
  return <Superficie tipo="convidado">{children}</Superficie>;
}
