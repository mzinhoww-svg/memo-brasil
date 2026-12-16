"use client";
import { useEffect, useSyncExternalStore } from "react";
import { devToolsEnabled } from "@/lib/dev-tools";

/**
 * Direção do convidado: a nova (abas Festa · Fotos · Você) é o padrão em todo lugar. Para comparar, a antiga ainda abre com
 * `?direcao=atual`, só com as ferramentas de dev ligadas e nunca no deploy de produção da Vercel (mesma trava de `/dev/*`).
 * A escolha vale para a visita (cookie de sessão); `?direcao=convidado` volta para a nova.
 */
export const direcaoLiberada = (): boolean =>
  devToolsEnabled() && process.env.NEXT_PUBLIC_MM_VERCEL_ENV !== "production" && process.env.VERCEL_ENV !== "production";

export const DIRECAO_COOKIE = "rv-direcao";
const listeners = new Set<() => void>();
const read = () => !(direcaoLiberada() && typeof document !== "undefined" && document.cookie.split("; ").includes(`${DIRECAO_COOKIE}=atual`));

export function setDirecaoConvidado(on: boolean): void {
  if (typeof document === "undefined") return;
  document.cookie = on ? `${DIRECAO_COOKIE}=; path=/; max-age=0; SameSite=Lax` : `${DIRECAO_COOKIE}=atual; path=/; SameSite=Lax`;
  listeners.forEach((l) => l());
}

/** A direção nova está valendo? (Padrão: sim. No servidor: sim.) */
export function useDirecaoConvidado(): boolean {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => true);
}

/** Lê `?direcao=` da URL (só em dev) e troca a direção da visita (chamado pelo layout do convidado). */
export function useDirecaoFromUrl(): void {
  useEffect(() => {
    if (!direcaoLiberada()) return;
    const q = new URLSearchParams(window.location.search).get("direcao");
    if (q === "convidado") setDirecaoConvidado(true);
    else if (q === "atual") setDirecaoConvidado(false);
  }, []);
}
