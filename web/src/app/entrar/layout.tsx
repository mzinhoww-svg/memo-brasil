import type { ReactNode } from "react";
import { Superficie } from "@/components/revela/Superficie";
import { BARRA } from "@/lib/barra-sistema";

export const viewport = BARRA.anfitriao;

export default function EntrarLayout({ children }: { children: ReactNode }) {
  return <Superficie tipo="anfitriao">{children}</Superficie>;
}
