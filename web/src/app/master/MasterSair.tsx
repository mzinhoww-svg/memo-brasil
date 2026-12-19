"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/features/app/provider";

const SAIR = <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M16 17l5-5-5-5M21 12H9" />;

/** Sair da conta no Master. Padrão: botão de ícone no cartão do operador (pé do menu).
 *  `linha`: linha "Sair e entrar com outra conta" no cartão da M32 (conta sem papel). Depois de sair, /master mostra a entrada. */
export function MasterSair({ linha = false }: { linha?: boolean }) {
  const { signOut } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function sair() {
    if (busy) return;
    setBusy(true);
    try {
      await signOut();
    } finally {
      // o layout do Master é resolvido no servidor: refresh faz ele ver a sessão já sem cookie e mostrar a entrada
      router.replace("/master");
      router.refresh();
    }
  }
  const icon = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{SAIR}</svg>;
  if (linha) {
    return (
      <button type="button" className="rv-row msair-linha" onClick={() => void sair()} disabled={busy} data-testid="master-sair-linha">
        {icon}
        <div className="rv-row__text">Sair e entrar com outra conta<span className="rv-row__meta">Use a conta Google da equipe</span></div>
      </button>
    );
  }
  return (
    <button type="button" className="msair" onClick={() => void sair()} disabled={busy} aria-label="Sair da conta" title="Sair da conta" data-testid="master-sair">
      {icon}
    </button>
  );
}
