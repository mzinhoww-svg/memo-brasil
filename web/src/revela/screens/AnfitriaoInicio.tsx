/* Anfitriao-inicio.html (16): mesmo markup da referência; dados reais por props (padrão = desenho). */
import Link from "next/link";
import { CamRecorte } from "@/components/revela/CamRecorte";
import { FaseTag } from "@/components/revela/FaseTag";
import type { Fase } from "@/domain/reveal";
import type { Wrap } from "@/domain/options";
import { HostTabs } from "../HostTabs";

export interface ShelfItem { id: string; name: string; wrap: Wrap; fase: Fase; /** Palavra da etiqueta: "Revela em 2 dias", "Revelada". */ faseTexto: string; href?: string }
export interface AnfitriaoInicioProps {
  /** Câmera em destaque; ausente = estado vazio (só a prateleira e o botão de montar). */
  hero?: { name: string; wrap: Wrap; fase: Fase; faseTexto: string; live: boolean; /** "Fecha 23:59", data da festa ou "Encerrada". */ stamp: string; caption: string; openHref: string; /** Ausente: "Abrir câmera". Depois da festa não há mais câmera para abrir. */ openLabel?: string; qrHref: string; panelHref?: string; onShare?: () => void } | null;
  shelf?: ShelfItem[];
}

export const HOST_HOME_REF: Required<AnfitriaoInicioProps> = {
  hero: { name: "Ana & Leo", wrap: "casamento", fase: "guardada", faseTexto: "Fotos guardadas", live: true, stamp: "Fecha 23:59", caption: "32 convidados entraram · 418 poses tiradas", openHref: "#", qrHref: "#" },
  shelf: [
    { id: "a", name: "30 anos do Rafa", wrap: "aniversario", fase: "guardada", faseTexto: "Revela em 2 dias" },
    { id: "b", name: "Happy hour", wrap: "noite", fase: "revelada", faseTexto: "Revelada" },
  ],
};

export function AnfitriaoInicio({ hero = HOST_HOME_REF.hero, shelf = HOST_HOME_REF.shelf }: AnfitriaoInicioProps = {}) {
  return (
    <>
    <div className="scr">
      <div className="safe safe--tabs">
        <div className="row between">
          <h1 className="rv-title-lg" style={{ fontSize: "1.875rem" }}>Suas câmeras</h1>
          <Link href="/criar" className="rv-icon-btn" aria-label="Montar câmera">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Link>
        </div>
        {hero && (
          <div className="hero-ev" data-fase={hero.fase}>
            <div className="ev-topo">
              <FaseTag fase={hero.fase}>{hero.faseTexto}</FaseTag>
              {hero.live && <span className="live"><i className="rv-live-dot" />Rolando agora</span>}
            </div>
            <div className="ev-cam"><CamRecorte wrap={hero.wrap} alt={`Câmera ${hero.name}`} /></div>
            <h2 className="ev-title">{hero.name}</h2>
            <p className="rv-stamp" style={{ margin: "4px 0 0" }}>{hero.stamp}</p>
            <p className="rv-caption">{hero.caption}</p>
            <div className="row" style={{ gap: "8px", marginTop: "14px" }}>
              <Link href={hero.openHref} className="rv-btn rv-btn--block rv-btn--primary" style={{ flex: "1" }}>
                {!hero.openLabel && (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>)}
                {hero.openLabel ?? "Abrir câmera"}
              </Link>
              <Link href={hero.qrHref} className="rv-icon-btn" style={{ width: "56px", height: "56px" }} aria-label="QR code">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4" />
                </svg>
              </Link>
              <button type="button" className="rv-icon-btn" style={{ width: "56px", height: "56px" }} aria-label="Compartilhar" onClick={hero.onShare}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v13M7 8l5-5 5 5" />
                  <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
                </svg>
              </button>
            </div>
            {hero.panelHref && (
              <Link href={hero.panelHref} className="rv-btn rv-btn--block rv-btn--line" style={{ marginTop: "8px" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>
                Painel do evento
              </Link>
            )}
          </div>
        )}
        {shelf.length > 0 && (
          <>
            <h2 className="rv-group-h shelf-h">Na prateleira</h2>
            <div className="shelf">
              {shelf.map((it, i) => (
                <Link key={it.id} href={it.href ?? "#"} className="shelf-item rv-rise" style={{ "--i": Math.min(i, 8) } as React.CSSProperties}>
                  <CamRecorte wrap={it.wrap} alt={`Câmera ${it.name}`} />
                  <b>{it.name}</b>
                  <FaseTag fase={it.fase}>{it.faseTexto}</FaseTag>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
      <HostTabs current="cameras" />
      <div className="home-ind" />
    </div>
    </>
  );
}
