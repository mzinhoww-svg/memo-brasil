"use client";
import "./convidado.css";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type Ref, type UIEvent } from "react";
import { IcCamera, IcFesta, IcFotos, IcVoce } from "./icons";

export type CvTab = "festa" | "fotos" | "voce";

const TABS: { id: CvTab; label: string; icon: () => ReactNode }[] = [
  { id: "festa", label: "Festa", icon: IcFesta },
  { id: "fotos", label: "Fotos", icon: IcFotos },
  { id: "voce", label: "Você", icon: IcVoce },
];

export interface CvTabBarProps {
  current: CvTab;
  /** Destino de cada aba (app) ou `onSelect` (página de desenho). */
  hrefs?: Partial<Record<CvTab, string>>;
  onSelect?: (tab: CvTab) => void;
  /** Evento rolando: o obturador fica ao lado das abas. É ação, não destino; some quando o evento acaba. */
  camera?: { href?: string; onOpen?: () => void; poses: number | null } | null;
  /** Ponto laranja numa aba (ex.: fotos reveladas que a pessoa ainda não viu). */
  dot?: CvTab;
}

/** Barra de abas flutuante: três destinos (Festa · Fotos · Você) e, durante a festa, o obturador como único bloco cheio. */
export function CvTabBar({ current, hrefs, onSelect, camera, dot }: CvTabBarProps) {
  const camLabel = camera ? (camera.poses === null ? "Abrir câmera" : `Abrir câmera, ${camera.poses} ${camera.poses === 1 ? "pose restante" : "poses restantes"}`) : "";
  return (
    <div className="cv-bar">
      <nav className="cv-tabs" aria-label="Navegação do evento">
        {TABS.map((t) => {
          const on = t.id === current;
          const inner = (<>{t.icon()}<span>{t.label}</span>{dot === t.id && !on && <i className="cv-tab__dot" aria-hidden="true" />}</>);
          const label = dot === t.id && !on ? `${t.label}, novidade` : undefined;
          const href = hrefs?.[t.id];
          return href ? (
            <Link key={t.id} href={href} prefetch className="cv-tab rv-press" aria-current={on ? "page" : undefined} aria-label={label}>{inner}</Link>
          ) : (
            <button key={t.id} type="button" className="cv-tab rv-press" aria-current={on ? "page" : undefined} aria-label={label} onClick={() => onSelect?.(t.id)}>{inner}</button>
          );
        })}
      </nav>
      {camera && (camera.href ? (
        <Link href={camera.href} className="cv-shutter rv-press" aria-label={camLabel}><IcCamera />{camera.poses !== null && <b className="cv-shutter__n" aria-hidden="true">{camera.poses}</b>}</Link>
      ) : (
        <button type="button" className="cv-shutter rv-press" aria-label={camLabel} onClick={camera.onOpen} style={{ border: 0, cursor: "pointer" }}><IcCamera />{camera.poses !== null && <b className="cv-shutter__n" aria-hidden="true">{camera.poses}</b>}</button>
      ))}
    </div>
  );
}

export interface CvScreenProps {
  /** Título grande (Gloock). Ao rolar, encolhe para a barra de cima em vidro. */
  title: string;
  /** Sobrelinha mono (data, "ao vivo"). */
  kicker?: ReactNode;
  /** Linha sob o título (P2: "Revela dom, 12:00"). */
  sub?: ReactNode;
  /** Ação à direita do título grande (44px). */
  trailing?: ReactNode;
  tabs: CvTabBarProps;
  children: ReactNode;
  scrollRef?: Ref<HTMLDivElement>;
  onScroll?: (e: UIEvent<HTMLDivElement>) => void;
  /** id do título, para `aria-labelledby` da tela */
  id?: string;
}

/** Moldura de toda tela de aba do convidado: título grande que encolhe, conteúdo que rola, abas flutuantes. */
export function CvScreen({ title, kicker, sub, trailing, tabs, children, scrollRef, onScroll, id = "cv-titulo" }: CvScreenProps) {
  const [collapsed, setCollapsed] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = head.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // o título grande saiu por baixo da barra de cima (44px + área segura): a barra compacta assume
    const io = new IntersectionObserver(([e]) => setCollapsed(!e.isIntersecting && e.boundingClientRect.top < 80), { rootMargin: "-64px 0px 0px 0px", threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="cv" data-collapsed={collapsed} aria-labelledby={id} role="region">
      <div className="cv-nav" aria-hidden={!collapsed}>
        <span />
        <span className="cv-nav__title">{title}</span>
        <span />
      </div>
      <div className="cv-scroll" ref={scrollRef} onScroll={onScroll}>
        <header className="cv-head">
          {kicker && <div className="cv-kicker">{kicker}</div>}
          <div className="cv-head__row">
            <h1 id={id} ref={head} className="cv-title">{title}</h1>
            {trailing}
          </div>
          {sub && <p className="cv-sub">{sub}</p>}
        </header>
        {children}
      </div>
      <CvTabBar {...tabs} />
    </div>
  );
}

/** Controle segmentado (role=tablist): o marcador desliza entre os segmentos. */
export function CvSegmented<T extends string>({ label, items, value, onChange }: { label: string; items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const i = Math.max(0, items.findIndex((x) => x.id === value));
  return (
    <div className="cv-seg-wrap">
      <div className="cv-seg" role="tablist" aria-label={label} style={{ ["--n" as string]: items.length, ["--i" as string]: i }}>
        <span className="cv-seg__thumb" aria-hidden="true" />
        {items.map((it) => (
          <button key={it.id} type="button" role="tab" aria-selected={it.id === value} onClick={() => onChange(it.id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const n = (i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
              onChange(items[n].id);
              (e.currentTarget.parentElement?.querySelectorAll("button")[n] as HTMLButtonElement | undefined)?.focus();
            }}
            tabIndex={it.id === value ? 0 : -1}>{it.label}</button>
        ))}
      </div>
    </div>
  );
}
