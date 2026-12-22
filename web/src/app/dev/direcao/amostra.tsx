"use client";
import Link from "next/link";
import type { EtapaPainel } from "@/features/admin/bloco-principal";
import { PainelFases, painelFasesExemplo } from "@/revela/screens/PainelFases";

const FASES: { f: EtapaPainel; label: string }[] = [
  { f: "preparar", label: "Antes" }, { f: "festa", label: "Na festa" }, { f: "laboratorio", label: "Filme" }, { f: "revelado", label: "Revelado" },
];

/** Seletor fixo de fase (só na amostra) sobre o painel proposto. */
export function Amostra({ fase }: { fase: EtapaPainel }) {
  return (
    <>
      <nav className="dz-demo" aria-label="Fase do exemplo">
        {FASES.map((x) => (
          <Link key={x.f} href={`/dev/direcao?fase=${x.f}`} aria-current={x.f === fase ? "page" : undefined}>{x.label}</Link>
        ))}
        <Link href="/dev/revela/Painel-resumo" className="dz-demo__atual">Ver o atual</Link>
      </nav>
      <main className="painel-scope"><PainelFases {...painelFasesExemplo(fase)} /></main>
    </>
  );
}
