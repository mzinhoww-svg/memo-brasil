import type { Metadata } from "next";
import { Superficie } from "@/components/revela/Superficie";
import { BARRA } from "@/lib/barra-sistema";

export const metadata: Metadata = { title: "Sair dos avisos por e-mail", robots: { index: false, follow: false } };

export const viewport = BARRA.site;

export default function EmailLayout({ children }: { children: React.ReactNode }) {
  return <Superficie tipo="site">{children}</Superficie>;
}
