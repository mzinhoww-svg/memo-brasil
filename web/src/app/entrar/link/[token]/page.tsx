import type { Metadata } from "next";
import { linkPreview } from "@/features/share/previews";
import { LinkLogado } from "./LinkLogado";

/** Prévia da mensagem pelo `?v=` (qr, plano, pagamento): o WhatsApp mostra o que o link abre, não a home. A chave não é lida aqui. */
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  return linkPreview((await searchParams).v);
}

export default function Page() {
  return <LinkLogado />;
}
