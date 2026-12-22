import type { ReactNode } from "react";
import { Superficie } from "@/components/revela/Superficie";
import { BARRA } from "@/lib/barra-sistema";

export const viewport = BARRA.convidado;

export default function LinkCurtoLayout({ children }: { children: ReactNode }) {
  return <Superficie tipo="convidado">{children}</Superficie>;
}
