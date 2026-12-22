import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { devToolsEnabled } from "@/lib/dev-tools";
import { Superficie } from "@/components/revela/Superficie";
import { Amostra } from "./amostra";

export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Amostra da direção · Revela" };

/** Amostra da proposta de direção (painel por fases), com dados de exemplo. Só no build de desenvolvimento. */
export default async function DevDirecao({ searchParams }: { searchParams: Promise<{ fase?: string }> }) {
  if (!devToolsEnabled() || process.env.VERCEL_ENV === "production") notFound();
  const { fase } = await searchParams;
  return <Superficie tipo="anfitriao"><Amostra fase={fase === "festa" || fase === "laboratorio" || fase === "revelado" ? fase : "preparar"} /></Superficie>;
}
