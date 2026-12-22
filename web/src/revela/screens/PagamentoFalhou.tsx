"use client";
/* Gerado de design-system/revela/html/Pagamento-falhou.html por scripts/html-to-tsx.mjs. Markup, classes, textos e estilos inline = referência. */
import { useRef } from "react";
import { Icon } from "@/components/revela/Icon";
import { stampSlam } from "@/lib/motion/revela-motion";
import { useMomentOnce } from "@/lib/motion/use-moments";

export interface PagamentoFalhouProps { title?: string; message?: string; stamp?: string; primary?: string; secondary?: string | null; onClose?: () => void; onPrimary?: () => void; onSecondary?: () => void }

/** O ícone segue o que o botão diz; "Voltar aos planos" ou "Tentar de novo" não são Pix nem cartão. */
function IconeDe({ texto }: { texto: string }) {
  const nome = /pix/i.test(texto) ? "pix" : /cartão/i.test(texto) ? "cartao" : undefined;
  return nome ? <Icon name={nome} decorative size={18} /> : null;
}

export function PagamentoFalhou({ title = "O banco recusou", message = "O cartão final 4417 não foi aprovado. Nada foi cobrado. Tente com Pix ou com outro cartão.", stamp = "Recusado", primary = "Pagar com Pix", secondary = "Usar outro cartão", onClose, onPrimary, onSecondary }: PagamentoFalhouProps = {}) {
  const mark = useRef<HTMLSpanElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  // recusado ou expirado: o carimbo bate no papel (sem confete)
  useMomentOnce(true, () => { if (mark.current) void stampSlam(mark.current, paper.current ?? undefined); });
  return (
    <>
    <div className="scr">
      <div className="safe" style={{ "alignItems": "center", "textAlign": "center" }}>
        <div className="row between" style={{ "alignSelf": "stretch" }}>
          <button type="button" className="rv-icon-btn" aria-label="Fechar" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <span />
        </div>
        <div className="failviz failviz--cartao">
          <div ref={paper} className="failcard" aria-hidden="true"><i /><i /><i /></div>
          <span className="failstamp-pos">
            <span ref={mark} className="rv-stamp failstamp" data-testid="carimbo-falha" style={{ visibility: "hidden" }}>
              {stamp}
            </span>
          </span>
        </div>
        <h1 className="rv-title-lg">
          {title}
        </h1>
        <p className="rv-body muted" role="alert" style={{ "margin": "12px 0 0", "maxWidth": "300px" }}>
          {message}
        </p>
        <div className="grow" />
        <div className="stack" style={{ "alignSelf": "stretch" }}>
          <button type="button" className="rv-btn rv-btn--block rv-btn--primary" onClick={onPrimary}>
            <IconeDe texto={primary} />
            {primary}
          </button>
          {secondary && <button type="button" className="rv-btn rv-btn--block" onClick={onSecondary}>
            <IconeDe texto={secondary} />
            {secondary}
          </button>}
        </div>
      </div>
      <div className="home-ind" />
    </div>
    </>
  );
}
