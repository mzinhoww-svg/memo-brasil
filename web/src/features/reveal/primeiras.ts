"use client";
import { useSyncExternalStore } from "react";
import { withTransition } from "@/revela/convidado/transition";

/** Fotos que a pessoa viu na cena da revelação, por evento: abrem a lista nesta visita, na mesma ordem. Vive só na memória. */
const vistas = new Map<string, readonly string[]>();
const ouvintes = new Set<() => void>();
const NENHUMA: readonly string[] = [];

export function guardarPrimeiras(code: string, ids: readonly string[]): void {
  if ((vistas.get(code) ?? NENHUMA).join() === ids.join()) return;
  vistas.set(code, ids);
  ouvintes.forEach((f) => f());
}
const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export const usePrimeiras = (code: string): readonly string[] => useSyncExternalStore(assinar, () => vistas.get(code) ?? NENHUMA, () => NENHUMA);

/** A lista com as fotos da cena na frente; o resto fica na ordem em que estava. */
export function comPrimeiras<T extends { id: string }>(fotos: T[], ids: readonly string[]): T[] {
  if (!ids.length) return fotos;
  const frente = ids.flatMap((id) => fotos.find((f) => f.id === id) ?? []);
  return frente.length ? [...frente, ...fotos.filter((f) => !ids.includes(f.id))] : fotos;
}

function nomear(seletor: string, chave: string, ids: readonly string[]): void {
  document.querySelectorAll<HTMLElement>(seletor).forEach((el) => {
    const i = ids.indexOf(el.dataset[chave] ?? "");
    el.style.viewTransitionName = i >= 0 ? `rv-foto-${i}` : "";
  });
}

/** "Ver as fotos": cada foto da mesa anda até o lugar dela na lista. Sem View Transitions, ou com menos movimento, a tela troca na hora. */
export function abrirAsFotos(ids: readonly string[], abrir: () => void): Promise<void> {
  return withTransition(abrir, {
    before: () => nomear("[data-revelou]", "revelou", ids),
    after: () => nomear("[data-cv-photo]", "cvPhoto", ids),
  }).then(() => nomear("[data-cv-photo]", "cvPhoto", []));
}
