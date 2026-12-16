"use client";
import { useCallback, useRef, useState } from "react";
import { markOpened } from "./CvFotoAberta";
import { markThumb, withTransition } from "./transition";

/** Abre e fecha a foto com o elemento compartilhado: a miniatura cresce para a tela cheia e volta para o mesmo lugar. */
export function useSharedPhoto() {
  const [openId, setOpenId] = useState<string | undefined>();
  const last = useRef<string | undefined>(undefined);
  const open = useCallback((id: string) => {
    last.current = id;
    void withTransition(() => setOpenId(id), {
      before: () => markThumb(document, id),
      after: () => { markThumb(document, undefined); markOpened(document, true); },
    });
  }, []);
  const close = useCallback(() => {
    const id = last.current;
    void withTransition(() => setOpenId(undefined), {
      before: () => markOpened(document, true),
      after: () => markThumb(document, id),
    }).then(() => markThumb(document, undefined));
  }, []);
  // trocar de foto dentro da tela cheia não voa: só troca (e a volta mira a nova miniatura)
  const go = useCallback((id: string) => { last.current = id; setOpenId(id); }, []);
  return { openId, open, close, go };
}
