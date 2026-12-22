"use client";

import { usePrendeFoco } from "@/components/revela/usePrendeFoco";
import { RevealIntro } from "./RevealIntro";

/** Momento da revelação com o app aberto, sobre a tela em que a pessoa estava. `onTurn`: a animação acabou e a cor da fase pode trocar. Esc fecha. */
export function RevealTransition({ onTurn, onClose }: { onTurn: () => void; onClose: () => void }) {
  const box = usePrendeFoco<HTMLDivElement>(onClose);
  return (
    <div ref={box} role="dialog" aria-modal="true" aria-label="Revelação das fotos" data-testid="transicao-revelacao" tabIndex={-1} style={{ position: "fixed", inset: 0, zIndex: 60, background: "var(--revelado)", outline: "none" }}>
      <RevealIntro stage="revelou" onOpen={onClose} onTurn={onTurn} />
    </div>
  );
}
