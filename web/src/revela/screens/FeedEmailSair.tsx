"use client";
/* Feed-email-sair.html (24j): mesmo markup da referência; dados reais por props (padrão = desenho). */
import Link from "next/link";
import { Logo } from "@/components/revela/Logo";

export interface FeedEmailSairProps {
  /** duas linhas do título */
  heading?: [string, string];
  message?: string;
  /** "Abrir o feed" (ausente = botão sem destino) */
  feedHref?: string;
  feedLabel?: string;
  /** "Voltar a receber" (ausente = o botão não aparece) */
  onResubscribe?: () => void;
  resubscribeLabel?: string;
  busy?: boolean;
}

export function FeedEmailSair({ heading = ["Pronto, sem mais", "e-mails"], message = "bia.moraes@email.com não recebe mais avisos de Ana & Leo. As fotos continuam no feed.", feedHref, feedLabel = "Abrir o feed", onResubscribe, resubscribeLabel = "Voltar a receber", busy }: FeedEmailSairProps = {}) {
  return (
    <>
    <div className="scr">
      <div className="safe" style={{ "alignItems": "center", "textAlign": "center" }}>
        <div className="row" style={{ "gap": "10px", "marginTop": "20px" }}>
          <Logo tamanho={40} />
        </div>
        <div className="grow" style={{ "display": "flex", "flexDirection": "column", "alignItems": "center", "justifyContent": "center" }}>
          <div className="bankico">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M3 7l9 6 9-6" />
            </svg>
          </div>
          <h1 className="rv-title-lg" style={{ "marginTop": "18px" }}>
            {heading[0]}
            <br />
            {heading[1]}
          </h1>
          <p className="rv-body muted" style={{ "margin": "12px 0 0", "maxWidth": "300px" }}>
            {message}
          </p>
        </div>
        <div className="stack" style={{ "alignSelf": "stretch" }}>
          {feedHref ? <Link href={feedHref} className="rv-btn rv-btn--block rv-btn--primary">{feedLabel}</Link> : <button type="button" className="rv-btn rv-btn--block rv-btn--primary">Abrir o feed</button>}
          {(onResubscribe || !feedHref) && <button type="button" className="rv-btn rv-btn--block" onClick={onResubscribe} disabled={busy}>{resubscribeLabel}</button>}
        </div>
      </div>
      <div className="home-ind" />
      <div className="grain" />
    </div>
    </>
  );
}
