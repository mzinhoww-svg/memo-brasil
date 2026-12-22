"use client";
import { useEffect, useRef, type RefObject } from "react";
import { focusables } from "./Sheet";

/**
 * Para telas que se comportam como folha mas têm moldura própria: o foco entra ao abrir, o Tab fica dentro, Esc fecha e o foco volta para quem abriu.
 * Sem `aoFechar` (telas de referência) não faz nada.
 */
export function usePrendeFoco<T extends HTMLElement>(aoFechar: (() => void) | undefined): RefObject<T | null> {
  const ref = useRef<T>(null);
  const fechar = useRef(aoFechar);
  useEffect(() => { fechar.current = aoFechar; });
  const ativo = aoFechar !== undefined;
  useEffect(() => {
    const painel = ref.current;
    if (!ativo || !painel) return;
    const antes = document.activeElement as HTMLElement | null;
    painel.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation(); // a foto aberta por baixo também ouve Esc: só a folha de cima fecha
        fechar.current?.();
        return;
      }
      if (e.key !== "Tab") return;
      const itens = focusables(painel).filter((x) => !x.closest("[inert]"));
      if (!itens.length) { e.preventDefault(); return; }
      const i = itens.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey ? i <= 0 : i === -1 || i === itens.length - 1) {
        e.preventDefault();
        itens[e.shiftKey ? itens.length - 1 : 0].focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      if (antes?.isConnected) antes.focus({ preventScroll: true });
    };
  }, [ativo]);
  return ref;
}
