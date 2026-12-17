"use client";
/* eslint-disable @next/next/no-img-element -- URLs assinadas do Storage, com validade; next/image não se aplica */

import { useCallback, useEffect, useRef, useState } from "react";
import { Ico } from "@/revela/master-kit";

export interface GaleriaFoto {
  id: string; thumb: string | null; full: string | null;
  author: string; when: string; moment: string | null; caption: string | null;
  /** "oculta" / "removida"; null quando visível. */
  status: string | null; reports: number;
}

/** Grade de miniaturas + visualização ampliada (setas do teclado navegam, Esc fecha). URLs assinadas valem 1 h. */
export function FotosGaleria({ fotos }: { fotos: GaleriaFoto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const go = useCallback((delta: number) => setOpen((i) => (i === null ? i : (i + delta + fotos.length) % fotos.length)), [fotos.length]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal?.();
    if (open === null && d.open) { d.close?.(); opener.current?.focus(); }
  }, [open]);

  const f = open !== null ? fotos[open] : null;
  return (
    <>
      <ul className="mfotos" aria-label="Fotos da festa">
        {fotos.map((p, i) => (
          <li key={p.id}>
            <button type="button" className="mfotos__item" onClick={(e) => { opener.current = e.currentTarget; setOpen(i); }}
              aria-label={`Foto de ${p.author}, ${p.when}${p.status ? `, ${p.status}` : ""}`}>
              {p.thumb ? <img src={p.thumb} alt="" loading="lazy" decoding="async" /> : <span className="mfotos__falta">sem arquivo</span>}
              {p.status && <em className="mfotos__tag">{p.status}</em>}
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="mfotos-ver" aria-label={f ? `Foto de ${f.author}` : "Foto"} onClose={close} onCancel={close}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); }}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        {f && (
          <div className="mfotos-ver__box">
            <div className="mfotos-ver__img">
              {f.full ? <img src={f.full} alt={f.caption ?? `Foto de ${f.author}`} /> : <span className="mfotos__falta">Arquivo não encontrado</span>}
            </div>
            <div className="mfotos-ver__bar">
              <div className="mfotos-ver__meta">
                <b>{f.author}</b>
                <span className="rv-caption">{[f.when, f.moment, f.status, f.reports ? `${f.reports} denúncia${f.reports === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ")}</span>
                {f.caption && <span>{f.caption}</span>}
              </div>
              <div className="row" style={{ gap: "8px" }}>
                <span className="rv-caption">{(open ?? 0) + 1} de {fotos.length}</span>
                <button type="button" className="rv-btn rv-btn--sm" onClick={() => go(-1)} aria-label="Foto anterior"><Ico n="back" /></button>
                <button type="button" className="rv-btn rv-btn--sm" onClick={() => go(1)} aria-label="Próxima foto"><Ico n="chevron" /></button>
                {f.full && <a className="rv-btn rv-btn--sm" href={f.full} target="_blank" rel="noopener noreferrer"><Ico n="download" />Original</a>}
                <button type="button" className="rv-btn rv-btn--sm" onClick={close} autoFocus>Fechar</button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
