"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { UpsellOffer } from "./types";
import { markUpsell, openUpsell, type UpsellKind } from "./upsell";

/** Resposta que demora mais que isto chega tarde demais para interromper a pessoa. */
const ANSWER_LIMIT_MS = 2_000;
/** O plano novo não abriu até aqui: os botões voltam. */
const NAVIGATE_LIMIT_MS = 8_000;

/** O que já apareceu nesta visita. O banco também sabe, mas a marca pode ainda estar a caminho quando a pessoa volta à tela. */
const shown = new Set<string>();

interface Ask { id: string; answer: Promise<UpsellOffer | null>; until: number; /** Já mostrou, já passou da hora ou a pessoa já mexeu. */ closed: boolean }

export interface Upsell {
  offer: UpsellOffer | null;
  /** A pessoa escolheu um plano e a tela dele está abrindo. */
  busy: boolean;
  error?: string;
  /** Fecha e fica como está. */
  stay: () => void;
  /** Vai para um plano. O popup continua na tela, travado, até ela mudar. */
  go: (choice: "aceitou" | "ficou", navigate: () => void) => void;
}

/** Pergunta ao banco, uma vez por montagem e só enquanto `when`, se o popup aparece; descarta a resposta de quem já mexeu na tela. */
export function useUpsell(eventId: string, kind: UpsellKind, when: boolean): Upsell {
  const [offer, setOffer] = useState<UpsellOffer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const ask = useRef<Ask | null>(null);
  const chosen = useRef(false);

  useEffect(() => {
    const id = `${eventId}:${kind}`;
    if (!when) { if (ask.current) ask.current.closed = true; return; }
    if (shown.has(id) || (kind === "antes_de_pagar" && shown.has(`${eventId}:limite`))) return; // o do painel também conta, como no banco
    // o efeito repete no StrictMode: a segunda vez continua a mesma pergunta
    if (ask.current?.id !== id) ask.current = { id, answer: openUpsell(eventId, kind), until: Date.now() + ANSWER_LIMIT_MS, closed: false };
    const mine = ask.current;
    if (mine.closed) return;
    const stop = () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", drop, true);
      document.removeEventListener("keydown", drop, true);
    };
    const drop = () => { mine.closed = true; stop(); };
    const timer = setTimeout(drop, Math.max(0, mine.until - Date.now()));
    document.addEventListener("pointerdown", drop, true);
    document.addEventListener("keydown", drop, true);
    let live = true;
    void mine.answer.then((answer) => {
      if (!live || mine.closed) return;
      drop();
      if (!answer || document.querySelector('[aria-modal="true"]')) return;
      shown.add(id);
      setOffer(answer);
      markUpsell(eventId, kind, "visto");
    });
    return () => { live = false; stop(); };
  }, [eventId, kind, when]);

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => { setBusy(false); setError("Não deu para abrir. Tente de novo."); }, NAVIGATE_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [busy]);

  const choose = useCallback((choice: "aceitou" | "ficou") => {
    if (chosen.current) return;
    chosen.current = true;
    markUpsell(eventId, kind, choice);
  }, [eventId, kind]);
  const stay = useCallback(() => { choose("ficou"); setOffer(null); }, [choose]);
  const go = useCallback((choice: "aceitou" | "ficou", navigate: () => void) => {
    choose(choice);
    setError(undefined);
    setBusy(true);
    navigate();
  }, [choose]);

  return { offer, busy, error, stay, go };
}
