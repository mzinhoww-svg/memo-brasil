"use client";
/* eslint-disable @next/next/no-img-element -- fotos de exemplo já no tamanho certo */
import { useState } from "react";
import { Button, Icon, Sheet } from "@/components/revela";
import { Mascote } from "@/revela/Mascote";
import type { TextosDoPopup } from "./upsell-copy";

export interface PopupOfertaProps {
  textos: TextosDoPopup;
  /** Três fotos de exemplo, só enfeite. */
  fotos: string[];
  /** O plano novo está abrindo: nada responde nem fecha. */
  busy?: boolean;
  error?: string;
  onAccept: () => void;
  /** X, Esc, toque fora, arrastar e voltar do celular. */
  onStay: () => void;
  /** Botão 2 quando ele também leva a um plano (painel cheio). Sem ela, ele é `onStay`. */
  onSecondary?: () => void;
}

const SETA = <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

/** Popup de oferta: só desenha. Nunca cobra; quem cobra é a tela de pagamento. */
export function PopupOferta({ textos, fotos, busy = false, error, onAccept, onStay, onSecondary = onStay }: PopupOfertaProps) {
  const [semFotos, setSemFotos] = useState(false);
  return (
    <Sheet
      className="popup-oferta" title={textos.titulo} history onClose={() => { if (!busy) onStay(); }}
      topo={(
        <div className="popup-oferta__topo">
          <Mascote nome={textos.mascote} />
          <p className="popup-oferta__balao">{textos.balao}</p>
          <button type="button" className="rv-icon-btn" aria-label="Fechar" disabled={busy} onClick={onStay}><Icon name="fechar" decorative /></button>
        </div>
      )}
      footer={(
        <div className="popup-oferta__acoes">
          {error && <p className="popup-oferta__erro" role="alert">{error}</p>}
          <Button block disabled={busy} onClick={onAccept}>{busy ? "Abrindo pagamento…" : <>{textos.aceitar}{SETA}</>}</Button>
          <Button variant="secundario" block disabled={busy} onClick={onSecondary}>{textos.segundo}</Button>
        </div>
      )}
    >
      {!semFotos && (
        <div className="popup-oferta__fotos" aria-hidden="true">
          {fotos.map((src) => (
            <span className="rv-print" key={src}><img src={src} alt="" width={480} height={360} loading="lazy" decoding="async" onError={() => setSemFotos(true)} /></span>
          ))}
        </div>
      )}
      <ul className="popup-oferta__itens">
        {textos.itens.map(({ antes, forte, depois }) => (
          <li key={antes}><i aria-hidden="true"><Icon name="check" size={15} strokeWidth={3} decorative /></i><span>{antes}{forte && <strong>{forte}</strong>}{depois}</span></li>
        ))}
      </ul>
      <div className="popup-oferta__precos">
        {textos.precos.map(({ rotulo, de, por }) => (
          <p key={rotulo}>{rotulo}: {de && <><s><span className="rv-sr-only">de </span>{de}</s><span className="rv-sr-only"> por</span> </>}<strong>{por}</strong></p>
        ))}
        {textos.nota && <p className="popup-oferta__nota">{textos.nota}</p>}
      </div>
    </Sheet>
  );
}
