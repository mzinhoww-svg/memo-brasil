import type { ReactNode } from "react";
import { Superficie } from "@/components/revela/Superficie";
import { BARRA } from "@/lib/barra-sistema";

// Página toda cliente (dados no navegador): gera a casca sob demanda e guarda, para o prefetch trazer a página inteira.
export function generateStaticParams(): { code: string }[] {
  return [];
}
export const dynamicParams = true;

export const viewport = BARRA.convidado;

export default function Layout({ children }: { children: ReactNode }) {
  return <Superficie tipo="convidado">{children}</Superficie>;
}
