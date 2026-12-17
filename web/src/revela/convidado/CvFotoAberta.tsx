"use client";
import { useEffect, useId, useRef } from "react";
import { popHeart } from "@/lib/motion/use-moments";
import { CvPrint, type CvPhoto } from "./CvPrint";
import { IcBaixar, IcComentario, IcFechar, IcMais, IcSeta, IcVoltar } from "./icons";
import { SHARED_PHOTO, reducedMotion } from "./transition";

export interface CvReaction { kind: string; label: string; count: number; mine: boolean }

export interface CvFotoAbertaProps {
  photo: CvPhoto;
  /** "12 de 418" */
  position: string;
  reactions: CvReaction[];
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onReact: (kind: string) => void;
  onComment?: () => void;
  onMore?: () => void;
  onDownload?: () => void;
  /** primeira vez que a foto abre: sai do banho do laboratório (rv-develop) */
  develop?: boolean;
}

/**
 * Foto aberta: a impressão cresce da miniatura (View Transitions, nome compartilhado `cv-foto`) e volta para o mesmo lugar.
 * Fecha pelo botão de 44px, por Esc, pelo botão voltar do teclado e arrastando para baixo; setas e arraste lateral trocam de foto.
 */
export function CvFotoAberta(p: CvFotoAbertaProps) {
  const title = useId();
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const handlers = useRef(p);
  useEffect(() => { handlers.current = p; });

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handlers.current.onClose();
      if (e.key === "ArrowLeft") handlers.current.onPrev?.();
      if (e.key === "ArrowRight") handlers.current.onNext?.();
      if (e.key === "Tab" && root.current) {
        const f = Array.from(root.current.querySelectorAll<HTMLElement>("button:not([disabled])"));
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const body = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = body; prev?.focus?.({ preventScroll: true }); };
  }, []);

  // arrastar: para baixo fecha; para os lados troca de foto. A impressão acompanha o dedo.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let s: { x: number; y: number; t: number; axis?: "x" | "y" } | null = null;
    const print = () => el.querySelector<HTMLElement>(".cv-print");
    const down = (e: PointerEvent) => { if (e.pointerType === "mouse") return; s = { x: e.clientX, y: e.clientY, t: e.timeStamp }; };
    const move = (e: PointerEvent) => {
      if (!s) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!s.axis) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; s.axis = Math.abs(dy) > Math.abs(dx) ? "y" : "x"; }
      const pr = print();
      if (!pr) return;
      pr.style.transition = "none";
      pr.style.transform = s.axis === "y" ? `translateY(${Math.max(0, dy)}px) scale(${1 - Math.min(0.15, Math.max(0, dy) / 1600)})` : `translateX(${dx * 0.6}px)`;
      if (root.current && s.axis === "y") root.current.style.backgroundColor = `color-mix(in srgb, var(--bg) ${Math.round(100 - Math.min(60, Math.max(0, dy) / 4))}%, transparent)`;
    };
    const up = (e: PointerEvent) => {
      if (!s) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y, v = Math.hypot(dx, dy) / Math.max(1, e.timeStamp - s.t);
      const axis = s.axis;
      s = null;
      const pr = print();
      const reset = () => { if (pr) { pr.style.transition = reducedMotion() ? "none" : "transform var(--rv-t-base) var(--rv-ease-out)"; pr.style.transform = ""; } if (root.current) root.current.style.backgroundColor = ""; };
      if (axis === "y" && (dy > 120 || (dy > 50 && v > 0.5))) { if (pr) pr.style.transform = ""; if (root.current) root.current.style.backgroundColor = ""; handlers.current.onClose(); return; }
      if (axis === "x" && Math.abs(dx) > 70) { reset(); if (dx < 0) handlers.current.onNext?.(); else handlers.current.onPrev?.(); return; }
      reset();
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => { el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, []);

  const x = p.photo;
  return (
    <div ref={root} className="cv-viewer" role="dialog" aria-modal="true" aria-labelledby={title}>
      <div className="cv-viewer__col">
        <div className="cv-viewer__top">
          <button ref={closeBtn} type="button" className="cv-iconbtn rv-press" aria-label="Fechar a foto" onClick={p.onClose}><IcFechar /></button>
          <span className="cv-viewer__pos" aria-live="polite">{p.position}</span>
          {p.onMore ? <button type="button" className="cv-iconbtn rv-press" aria-label="Mais opções da foto" onClick={p.onMore}><IcMais /></button> : <span style={{ width: 44 }} />}
        </div>
        <h2 id={title} className="rv-sr-only">{`Foto de ${x.author}, ${x.pose}`}</h2>
        <div ref={stage} className="cv-viewer__stage">
          <div style={{ width: "100%", display: "grid", placeItems: "center" }}>
            <span className="cv-viewer__photo" style={{ display: "block", width: "min(100%, calc((100dvh - 330px) * .72))" }}>
              <CvPrint id={`aberta-${x.id}`} src={x.full} alt={`Foto de ${x.author}`} capLeft={x.stamp} capRight={`por ${x.author}`} eager develop={p.develop} />
            </span>
          </div>
          {p.onPrev && <button type="button" className="cv-iconbtn cv-viewer__nav rv-press" style={{ left: 4 }} aria-label="Foto anterior" onClick={p.onPrev}><IcVoltar /></button>}
          {p.onNext && <button type="button" className="cv-iconbtn cv-viewer__nav rv-press" style={{ right: 4 }} aria-label="Próxima foto" onClick={p.onNext}><IcSeta /></button>}
        </div>
        <div className="cv-reacts" role="group" aria-label="Reagir">
          {p.reactions.map((r) => (
            <button key={r.kind} type="button" className="cv-react rv-press" aria-pressed={r.mine} onClick={(e) => { if (!r.mine) popHeart(e); p.onReact(r.kind); }} aria-label={`${r.label}, ${r.count}`}>
              {r.label}<span aria-hidden="true">{r.count}</span>
            </button>
          ))}
        </div>
        <div className="cv-viewer__by">
          <span className="cv-avatar" aria-hidden="true">{x.avatar}</span>
          <div className="cv-post__who" style={{ flex: 1 }}><b>{x.author}</b><span>{[x.pose, x.moment].filter(Boolean).join(" · ")}</span></div>
          {p.onComment && <button type="button" className="cv-iconbtn rv-press" aria-label="Comentários" onClick={p.onComment}><IcComentario /></button>}
          {p.onDownload && <button type="button" className="cv-iconbtn rv-press" aria-label="Baixar em alta" onClick={p.onDownload}><IcBaixar /></button>}
        </div>
      </div>
    </div>
  );
}

/** Nome do elemento compartilhado na foto aberta (o `.cv-print__img` dela). */
export function markOpened(root: ParentNode | null | undefined, on: boolean): void {
  root?.querySelectorAll<HTMLElement>('.cv-viewer [data-cv-photo^="aberta-"]').forEach((el) => { el.style.viewTransitionName = on ? SHARED_PHOTO : ""; });
}
