"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BackButton, PainelEmbedContext, PainelSlotsContext, type PainelSlots } from "@/revela/painel-ui";
import { LinhaTitulo, sairDaLista, voltarParaLista } from "@/revela/linha-titulo";
import type { Fase } from "@/domain/reveal";
import { CountBadge } from "./CountBadge";
import { Icon, type IconName } from "./Icon";
import { Logo } from "./Logo";

export interface PainelTab { href: string; label: string; icon: IconName; current: boolean; count?: number }

export interface PainelFrameProps {
  /** Título único da tela (o único `h1`). */
  title: string;
  /** Liga o título à linha que abriu a tela (ver revela/linha-titulo.tsx). */
  nome?: string;
  /** Nome do evento, em letra pequena sob o título. */
  eventName?: string;
  /** Rota pai: a seta leva para lá (nunca o histórico do navegador). */
  backHref: string;
  backLabel?: string;
  /** Partes do painel, no menu lateral das telas largas; sem elas (erro, sem acesso) o quadro mostra só o cabeçalho. */
  tabs?: PainelTab[];
  /** Fase do evento (`data-fase`): dá a cor aos blocos e etiquetas das telas do painel. */
  fase?: Fase;
  children: ReactNode;
}

/**
 * Quadro das telas do painel: cabeçalho fixo no topo (com a área segura), corpo com respiro para a barra do navegador e rodapé
 * fixo opcional (`PainelFoot`). No celular é uma coluna só; a partir de 768 px o menu lateral leva a cada parte do painel.
 */
export function PainelFrame({ title, nome, eventName, backHref, backLabel = "Voltar", tabs, fase, children }: PainelFrameProps) {
  const router = useRouter();
  const voltar = () => {
    // a lista se recoloca na linha tocada; sem ela, a rota abre do alto como sempre
    if (voltarParaLista(backHref, window.location.pathname)) router.push(backHref, { scroll: false });
    else router.push(backHref);
  };
  const topRef = useRef<HTMLDivElement>(null);
  const [foot, setFoot] = useState<HTMLElement | null>(null);
  const [action, setAction] = useState<HTMLElement | null>(null);
  const slots = useMemo<PainelSlots>(() => ({ foot, action }), [foot, action]);

  // alturas do cabeçalho e do rodapé fixos: o foco e o "rolar até" não ficam por baixo deles (scroll-padding no <html>)
  useEffect(() => {
    const html = document.documentElement;
    const put = (name: string, el: HTMLElement | null) => html.style.setProperty(name, `${el && el.childElementCount > 0 ? el.offsetHeight : 0}px`);
    const update = () => { put("--pf-top", topRef.current); put("--pf-foot", foot); };
    update();
    const cleanup = () => { html.style.removeProperty("--pf-top"); html.style.removeProperty("--pf-foot"); };
    if (typeof ResizeObserver === "undefined") return cleanup;
    const ro = new ResizeObserver(update);
    const mo = new MutationObserver(update);
    if (topRef.current) ro.observe(topRef.current);
    if (foot) { ro.observe(foot); mo.observe(foot, { childList: true }); }
    return () => { ro.disconnect(); mo.disconnect(); cleanup(); };
  }, [foot]);

  return (
    <main className="pf" data-fase={fase}>
      {tabs && tabs.length > 0 && (
        <div className="pf-lado no-print">
          <Link href="/eventos" className="pf-lado__marca" aria-label="revela: meus eventos"><Logo /></Link>
          <nav aria-label="Seções do painel">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} className="pf-lado__item" aria-current={t.current ? "page" : undefined}
              onClick={() => { if (tabs[0].current && !t.current) sairDaLista(tabs[0].href, t.href); }}>
              <Icon name={t.icon} decorative size={22} />
              <span>{t.label}</span>
              {t.count ? <CountBadge count={t.count} /> : null}
            </Link>
          ))}
          </nav>
        </div>
      )}
      <div ref={topRef} className="pf-top no-print">
        <header className="pf-head">
          <BackButton label={backLabel} onBack={voltar} />
          <div className="pf-heading">
            <LinhaTitulo nome={nome}><h1 className="pf-title">{title}</h1></LinhaTitulo>
            {eventName && <p className="pf-sub">{eventName}</p>}
          </div>
          <div className="pf-action" ref={setAction} />
        </header>
      </div>
      <PainelSlotsContext.Provider value={slots}>
        <PainelEmbedContext.Provider value>
          <div className="pf-body">{children}</div>
        </PainelEmbedContext.Provider>
      </PainelSlotsContext.Provider>
      <div className="pf-foot no-print" ref={setFoot} />
    </main>
  );
}
