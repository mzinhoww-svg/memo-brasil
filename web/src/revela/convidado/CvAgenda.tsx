"use client";
import { CvSheet } from "./CvSheet";

export interface CvMomento { time: string; name: string; state: "done" | "on" | "next" }

/** Programação numa gaveta: linha do tempo vertical (estrutura dominante da Programação, DESIGN 6.8). */
export function CvAgendaSheet({ place, moments, onClose }: { place?: string; moments: CvMomento[]; onClose: () => void }) {
  return (
    <CvSheet title="Programação" onClose={onClose}>
      {place && <p className="cv-label" style={{ margin: "0 0 var(--space-3)" }}>{place}</p>}
      {moments.length === 0 ? (
        <p className="cv-label">O anfitrião ainda não marcou os horários da festa.</p>
      ) : (
        <ol className="cv-timeline">
          {moments.map((m, i) => (
            <li key={i} data-state={m.state} aria-current={m.state === "on" ? "step" : undefined}>
              <time>{m.time}</time>
              <span>{m.name}{m.state === "on" && <span className="rv-sr-only"> (agora)</span>}</span>
            </li>
          ))}
        </ol>
      )}
    </CvSheet>
  );
}

/** Resumo para a linha da Festa: o que está acontecendo e o próximo. */
export function agendaResumo(moments: CvMomento[]): { now?: string; next?: string } | undefined {
  if (!moments.length) return undefined;
  const on = moments.find((m) => m.state === "on");
  const next = moments.find((m) => m.state === "next");
  if (!on && !next) return undefined;
  return { now: on ? `${on.name} · ${on.time}` : undefined, next: next ? `${next.name} · ${next.time}` : undefined };
}
