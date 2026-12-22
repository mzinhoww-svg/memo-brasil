"use client";

import { Button, WhatsappLogo } from "@/components/revela";
import { WA_COPY } from "./copy";
import { useWhatsappOptIn } from "./useWhatsappOptIn";

export type WhatsappVariant = "linha" | "compacta" | "passo";

/**
 * "Avisar no WhatsApp" no design Revela. Some sozinho quando o recurso está desligado, fora do modo nuvem, para quem não é participante e
 * depois da revelação, a menos que já esteja ativado. O link wa.me é pré-gerado: o toque é um <a href target=_blank> que abre o WhatsApp
 * na hora (sem aba em branco). Enquanto o link não está pronto, o botão mostra "Preparando o WhatsApp…".
 * Variantes: `linha` (grupo "Avisos" de Você), `compacta` (lembrete em telas de espera) e `passo` (etapa opcional da entrada).
 */
export function WhatsappOptIn({ eventId, variant, revealed = false, onContinue, onSkip }: {
  eventId: string; variant: WhatsappVariant; revealed?: boolean; onContinue?: () => void; onSkip?: () => void;
}) {
  const { live, status, phase, error, link, optin, opened, retry } = useWhatsappOptIn(eventId);
  if (!live || !status || !status.enabled || !status.eligible) return null;
  if (revealed && !optin) return null; // pós-evento fica fora do primeiro corte: nada de pedir opt-in depois da revelação

  const small = variant !== "passo";
  const cta = phase === "error" ? (
    <div className="stack">
      <p className="rv-field-erro" role="alert">{error}</p>
      <button type="button" className={`wa-btn${small ? " wa-btn--compacto" : ""}`} onClick={retry}><WhatsappLogo />{WA_COPY.retry}</button>
    </div>
  ) : link ? (
    <a className={`wa-btn${small ? " wa-btn--compacto" : ""}`} href={link} target="_blank" rel="noopener" onClick={opened} data-testid="wa-abrir">
      <WhatsappLogo />{phase === "opening" ? WA_COPY.opening : WA_COPY.button}
    </a>
  ) : (
    <span className={`wa-btn${small ? " wa-btn--compacto" : ""}`} role="button" aria-disabled="true" aria-busy="true" data-testid="wa-preparando">
      <span className="wa-spin" aria-hidden="true" />{WA_COPY.preparing}
    </span>
  );
  const waiting = (
    <div className="wa-wait" data-testid="wa-aguardando" role="status">
      <b><span className="wa-spin" aria-hidden="true" />{WA_COPY.waiting}</b>
      <span className="rv-caption">{WA_COPY.waitingHelp}</span>
      {link && <a className="wa-again" href={link} target="_blank" rel="noopener" onClick={opened}>{WA_COPY.reopen}</a>}
    </div>
  );
  const active = (
    <div className="stack" data-testid="wa-ativado">
      <span className="wa-ok" role="status"><WhatsappLogo />{WA_COPY.active}</span>
      <p className="rv-caption">{WA_COPY.howToStop}</p>
    </div>
  );
  const body = optin ? active : phase === "waiting" ? waiting : cta;

  if (variant === "linha") {
    // mesmo desenho das outras linhas de Você: ícone, texto + legenda, ação à direita (o verde só no ícone e no "Ativado ✓")
    const icon = <WhatsappLogo className="wa-icon" />;
    if (optin) {
      return (
        <div className="rv-row wa-row" data-testid="wa-linha">
          {icon}
          <div className="rv-row__text">Avisos no WhatsApp<div className="rv-row__meta"><span className="wa-ok-text">{WA_COPY.active}</span> · <span>{WA_COPY.howToStop}</span></div></div>
        </div>
      );
    }
    if (phase === "waiting") {
      return (
        <div className="rv-row wa-row" data-testid="wa-linha">
          {icon}
          <div className="rv-row__text" role="status">{WA_COPY.waiting}<div className="rv-row__meta">{WA_COPY.waitingHelp}</div></div>
          {link && <a className="rv-row__end wa-row__acao" href={link} target="_blank" rel="noopener" onClick={opened} aria-label={WA_COPY.reopen}>Abrir de novo</a>}
        </div>
      );
    }
    if (phase === "error") {
      return (
        <div className="rv-row wa-row" data-testid="wa-linha">
          {icon}
          <div className="rv-row__text"><span role="alert">{error}</span></div>
          <button type="button" className="rv-row__end wa-row__acao" onClick={retry}>{WA_COPY.retry}</button>
        </div>
      );
    }
    if (!link) {
      return (
        <div className="rv-row wa-row" data-testid="wa-linha" aria-busy="true">
          {icon}
          <div className="rv-row__text" data-testid="wa-preparando">{WA_COPY.preparing}<div className="rv-row__meta">{WA_COPY.privacy}</div></div>
          <span className="rv-row__end"><span className="wa-spin" aria-hidden="true" /></span>
        </div>
      );
    }
    return (
      <a className="rv-row wa-row" href={link} target="_blank" rel="noopener" onClick={opened} data-testid="wa-linha" aria-label={phase === "opening" ? WA_COPY.opening : WA_COPY.button}>
        {icon}
        <div className="rv-row__text">{phase === "opening" ? WA_COPY.opening : WA_COPY.button}<div className="rv-row__meta">{WA_COPY.privacy}</div></div>
        <span className="rv-row__end"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></span>
      </a>
    );
  }

  if (variant === "compacta") {
    if (optin) return null; // lembrete: some assim que ativa
    return (
      <div className="stack" data-testid="wa-compacta" style={{ marginTop: 14 }}>
        <p className="rv-caption">{WA_COPY.pitchShort}</p>
        {body}
        <p className="rv-caption">{WA_COPY.privacy}</p>
      </div>
    );
  }

  return (
    <div className="wa-hero" data-testid="wa-passo">
      <span className="wa-hero__badge" aria-hidden="true"><WhatsappLogo /></span>
      <h1 className="rv-title-lg" style={{ fontSize: 28 }}>{WA_COPY.stepTitle}</h1>
      <p className="rv-body muted">{WA_COPY.pitch}</p>
      {body}
      <p className="rv-caption">{WA_COPY.privacy}</p>
      {optin
        ? <Button block onClick={onContinue}>{WA_COPY.next}</Button>
        : <button type="button" className="wa-skip" onClick={onSkip ?? onContinue}>{WA_COPY.skip}</button>}
    </div>
  );
}
