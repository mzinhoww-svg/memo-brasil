"use client";
/* Gerado de design-system/revela/html/Main.html por scripts/html-to-tsx.mjs, depois ligado ao app: o vídeo é o da abertura (com quadro e "reduzir movimento"),
   "Tenho um convite" é link, e os botões de entrada vêm de fora (`actions`). Sem props, mostra os dados do desenho. */
import Link from "next/link";
import type { ReactNode } from "react";
import { Abertura } from "@/components/revela/Abertura";
import { Logo } from "@/components/revela/Logo";

export interface MainProps {
  /** Destino de "Tenho um convite". */
  inviteHref?: string;
  /** Aviso no topo do conteúdo (ex.: falha ao entrar com o Google). */
  banner?: ReactNode;
  /** Botões de entrada (dentro de `.stack`); sem isso, os dois do desenho. */
  actions?: ReactNode;
  /** Avisos e atalhos do app abaixo dos botões. */
  extra?: ReactNode;
  /** Menu da conta (anfitrião com sessão): vai no canto, ao lado do convite compacto. */
  account?: ReactNode;
  /** Promessa (h1) e frase de apoio; sem isso, os textos do desenho. */
  title?: ReactNode;
  lead?: ReactNode;
  /** Quem já está logado já aceitou: some a frase "Ao continuar, você aceita…" (os links seguem no rodapé do site). */
  hideLegal?: boolean;
  /** Links dos Termos e da Privacidade. */
  termsHref?: string;
  privacyHref?: string;
}

const DEFAULT_ACTIONS = (
  <>
    <button type="button" className="rv-btn rv-btn--block rv-btn--primary">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.5 12.2c0-.6-.1-1.2-.2-1.7H12v3.3h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.6-1.6 2.6-3.8 2.6-6.5z" />
        <path d="M12 21c2.4 0 4.5-.8 5.9-2.2L15 16.5c-.8.5-1.8.9-3 .9-2.3 0-4.3-1.6-5-3.7H4v2.3A9 9 0 0 0 12 21z" />
        <path d="M7 13.7a5.4 5.4 0 0 1 0-3.4V8H4a9 9 0 0 0 0 8z" />
        <path d="M12 6.6c1.3 0 2.5.5 3.4 1.3l2.6-2.6A9 9 0 0 0 4 8l3 2.3c.7-2.1 2.7-3.7 5-3.7z" />
      </svg>
      Continuar com Google
    </button>
    <button type="button" className="rv-btn rv-btn--block rv-btn--line">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 7l9 6 9-6" />
      </svg>
      Receber link por e-mail
    </button>
  </>
);

export function Main({ inviteHref = "/entrar#codigo", title, lead, account, hideLegal = false, banner, actions = DEFAULT_ACTIONS, extra, termsHref = "/termos", privacyHref = "/privacidade" }: MainProps = {}) {
  return (
    <>
    <div className="scr scr--scroll sobre-video">
      <Abertura />
      <div className="fade-top" />
      <div className="fade-bottom" />
      <div className="safe" style={{ "position": "relative", "zIndex": "2" }}>
        <div className="row between" style={{ "flexWrap": "wrap" }}>
          <Link href="/" className="row" style={{ "gap": "10px", "minHeight": "44px" }} aria-label="Revela, início">
            <Logo tamanho={40} />
          </Link>
          {/* "Tenho um convite" sem prefetch: a página de entrada usa o SDK do Supabase (~60 KB) e quase todo convidado chega
              pelo link do QR, direto no evento; o anfitrião, que é quem visita a home, não precisa dela baixada de antemão */}
          <div className="row" style={{ "gap": "4px" }}>
            {account ? (
              <Link href={inviteHref} prefetch={false} className="rv-icon-btn" aria-label="Tenho um convite" style={{ "color": "var(--ink)" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4" />
                </svg>
              </Link>
            ) : (
              <Link href={inviteHref} prefetch={false} className="rv-btn rv-btn--sm" style={{ "background": "var(--bg)" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4" />
                </svg>
                {" Tenho um convite"}
              </Link>
            )}
            {account}
          </div>
        </div>
        {banner}
        <div className="grow" />
        <h1 className="rv-display rv-display--main">
          {title ?? <>Cada convidado<br />é uma câmera.</>}
        </h1>
        <p className="rv-body muted" style={{ "margin": "14px 0 24px", "maxWidth": "320px" }}>
          {lead ?? "Monte a câmera do evento, espalhe o QR pela festa e veja tudo revelado no dia seguinte."}
        </p>
        <div className="stack">
          {actions}
        </div>
        {extra}
        {!hideLegal && (
          <p className="rv-caption center" style={{ "marginTop": "14px" }}>
            {"Ao continuar, você aceita os "}
            <Link href={termsHref} className="link">
              Termos
            </Link>
            {" e a "}
            <Link href={privacyHref} className="link">
              Privacidade
            </Link>
            .
          </p>
        )}
      </div>
      <div className="home-ind" />
    </div>
    </>
  );
}
