"use client";
/* Feed-email-sair.html (24j): mesmo markup da referência; dados reais por props (padrão = desenho). */
import Link from "next/link";
import { CascaSite } from "@/components/revela/CascaSite";

export interface FeedEmailSairProps {
  /** duas linhas do título */
  heading?: string;
  message?: string;
  /** "Ver as fotos" (ausente = botão sem destino) */
  feedHref?: string;
  feedLabel?: string;
  /** "Voltar a receber" (ausente = o botão não aparece) */
  onResubscribe?: () => void;
  resubscribeLabel?: string;
  busy?: boolean;
}

export function FeedEmailSair({ heading = "Pronto, sem mais e-mails", message = "bia.moraes@email.com não recebe mais avisos de Ana & Leo. As fotos continuam na Festa.", feedHref, feedLabel = "Ver as fotos", onResubscribe, resubscribeLabel = "Voltar a receber", busy }: FeedEmailSairProps = {}) {
  return (
    <CascaSite titulo={heading} pose="oi">
        <p className="rv-body">{message}</p>
        <div className="stack">
          {feedHref ? <Link href={feedHref} className="rv-btn rv-btn--block rv-btn--primary">{feedLabel}</Link> : <button type="button" className="rv-btn rv-btn--block rv-btn--primary">Ver as fotos</button>}
          {(onResubscribe || !feedHref) && <button type="button" className="rv-btn rv-btn--block" onClick={onResubscribe} disabled={busy}>{resubscribeLabel}</button>}
        </div>
    </CascaSite>
  );
}
