import type { ReactNode } from "react";
import { Superficie } from "@/components/revela/Superficie";
import { BARRA } from "@/lib/barra-sistema";

export const viewport = BARRA.site;

export default function AjudaLayout({ children }: { children: ReactNode }) {
  return <Superficie tipo="site">{children}</Superficie>;
}
