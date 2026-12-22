import type { ReactNode } from "react";
import { appPreview } from "@/features/share/previews";
import { Superficie } from "@/components/revela/Superficie";
import { BARRA } from "@/lib/barra-sistema";

export const metadata = appPreview("Seus eventos", "Acompanhe seus eventos no Revela: convidados, fotos e a hora da revelação.");

export const viewport = BARRA.anfitriao;

export default function EventosLayout({ children }: { children: ReactNode }) {
  return <Superficie tipo="anfitriao">{children}</Superficie>;
}
