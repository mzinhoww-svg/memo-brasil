import type { ReactNode } from "react";
import { appPreview } from "@/features/share/previews";

export const metadata = appPreview("Seus eventos", "Acompanhe seus eventos no Revela: convidados, fotos e a hora da revelação.");

export default function EventosLayout({ children }: { children: ReactNode }) {
  return children;
}
