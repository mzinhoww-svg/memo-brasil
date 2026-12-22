"use client";
/* A linha tocada numa lista vira o título da tela que abre, e o título volta a ser a mesma linha.
   Só o nome anda: com o mesmo `nome` na linha e no título, o React liga os dois na troca de rota. */
import { ViewTransition, type ReactNode } from "react";

export function LinhaTitulo({ nome, children }: { nome?: string; children: ReactNode }) {
  return nome ? <ViewTransition key={nome} name={nome} share="rv-titulo" default="none">{children}</ViewTransition> : <>{children}</>;
}

/** Nome da ligação entre um atalho do painel e o título da rota dele ("/painel/e1/convidados" → "painel-convidados"). */
export function nomeDaRota(href: string): string | undefined {
  const m = /^\/painel\/[^/]+\/([a-z0-9-]+)$/.exec(href);
  return m ? `painel-${m[1]}` : undefined;
}

/* ---------- voltar para a mesma linha ---------- */
interface Saida { base: string; destino: string; y: number; voltando: boolean }
let saida: Saida | undefined;

/** A pessoa abriu `destino` a partir da lista em `base`: guarda onde a lista estava. */
export function sairDaLista(base: string, destino: string): void {
  saida = { base, destino, y: window.scrollY, voltando: false };
}
/** A seta de voltar foi tocada em `de`, indo para `base`. Verdadeiro quando a lista sabe se recolocar sozinha (a rota não deve rolar para o alto). */
export function voltarParaLista(base: string, de: string): boolean {
  if (saida?.base !== base || saida.destino !== de) return false;
  saida.voltando = true;
  return true;
}
/** A lista montou de novo: devolve onde ela estava e qual linha foi tocada, uma vez só. */
export function chegarNaLista(base: string): { y: number; destino: string } | undefined {
  const s = saida;
  if (s?.base !== base || !s.voltando) return undefined;
  saida = undefined;
  return { y: s.y, destino: s.destino };
}
