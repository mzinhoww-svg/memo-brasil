"use client";
import { useEffect, type Dispatch, type RefObject } from "react";
import { reduced } from "@/lib/motion/revela-motion";
import type { AcaoDemo } from "./demo-estado";

/** Tempo de ler o título antes de a câmera se mexer. */
export const ESPERA_DEMO_MS = 2200;

/** A câmera de teste tira a primeira foto sozinha, uma vez, se estiver à vista. Qualquer toque ou tecla antes disso cancela para sempre. */
export function useDemoSozinha(visor: RefObject<HTMLElement | null>, despachar: Dispatch<AcaoDemo>): void {
  useEffect(() => {
    if (reduced()) return;
    const parar = () => {
      clearTimeout(t);
      removeEventListener("pointerdown", parar, true);
      removeEventListener("keydown", parar, true);
    };
    const t = setTimeout(() => {
      parar();
      const r = visor.current?.getBoundingClientRect();
      if (!r || document.hidden || r.top < 0 || r.bottom > innerHeight) return;
      despachar({ tipo: "disparar", agora: performance.now() });
    }, ESPERA_DEMO_MS);
    addEventListener("pointerdown", parar, true);
    addEventListener("keydown", parar, true);
    return parar;
  }, [visor, despachar]);
}
