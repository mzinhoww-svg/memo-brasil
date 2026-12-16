import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { devToolsEnabled } from "@/lib/dev-tools";
import { DevConvidado } from "./DevConvidado";

export const metadata: Metadata = { title: "Convidado · direção nova", robots: { index: false, follow: false } };

/** Desenho da direção nova do convidado com dados de exemplo, em todos os estados. Só no build de desenvolvimento, nunca em produção. */
export default function DevConvidadoPage() {
  if (!devToolsEnabled() || process.env.VERCEL_ENV === "production") notFound();
  return <Suspense fallback={null}><DevConvidado /></Suspense>;
}
