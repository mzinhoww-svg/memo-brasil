"use client";
/* Feed-email-sair.html (24j): mesmo markup da referência; dados reais por props (padrão = desenho). */
import Link from "next/link";
import { CascaSite } from "@/components/revela/CascaSite";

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

export function FeedEmailSair({ heading = ["Pronto, sem mais", "e-mails"], message = "bia.moraes@email.com não recebe mais avisos de Ana & Leo. As fotos continuam na Festa.", feedHref, feedLabel = "Abrir o feed", onResubscribe, resubscribeLabel = "Voltar a receber", busy }: FeedEmailSairProps = {}) {
  return (
    <CascaSite titulo={<>{heading[0]}<br />{heading[1]}</>} pose="oi">
        <p className="rv-body">{message}</p>
        <div className="stack">
          {feedHref ? <Link href={feedHref} className="rv-btn rv-btn--block rv-btn--primary">{feedLabel}</Link> : <button type="button" className="rv-btn rv-btn--block rv-btn--primary">Abrir o feed</button>}
          {(onResubscribe || !feedHref) && <button type="button" className="rv-btn rv-btn--block" onClick={onResubscribe} disabled={busy}>{resubscribeLabel}</button>}
        </div>
    </CascaSite>
  );
}
