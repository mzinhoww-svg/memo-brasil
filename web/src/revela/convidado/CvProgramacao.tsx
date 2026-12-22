"use client";
import type { CvMomento } from "./CvAgenda";
import { TopoAba } from "../TopoAba";
import { CvScreen, type CvBack, type CvTabBarProps } from "./CvShell";

const IcLocal = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" />
  </svg>
);

export interface CvProgramacaoProps {
  place: string;
  address?: string;
  moments: CvMomento[];
  sub?: string;
  back: CvBack;
  tabs?: CvTabBarProps;
}

/** Programação (tela empilhada sobre a Festa): onde é, e a linha do tempo dos momentos com o "agora" marcado. */
export function CvProgramacao({ place, address, moments, sub, back, tabs }: CvProgramacaoProps) {
  const agora = moments.find((m) => m.state === "on"), proximo = moments.find((m) => m.state === "next");
  const q = encodeURIComponent([place, address].filter(Boolean).join(" "));
  return (
    <CvScreen title="Programação" sub={sub} back={back} tabs={tabs} id="cv-prog">
      {agora ? <TopoAba rotulo="Agora" icone="agora" titulo={agora.name} texto={proximo && `Depois, às ${proximo.time}: ${proximo.name}`} />
        : proximo ? <TopoAba rotulo={`A seguir, às ${proximo.time}`} icone="agora" titulo={proximo.name} />
          : moments.length === 0 ? <TopoAba rotulo="Sem horário marcado" icone="calendario" titulo="A festa acontece, e você fotografa." texto="Quando o anfitrião marcar os momentos, eles aparecem aqui." />
            : <TopoAba rotulo="Tudo já aconteceu" icone="check" titulo="A programação terminou." />}
      <section className="cv-block cv-place" aria-label="Local">
        <IcLocal />
        <div><b>{place}</b>{address ? <small>{address}</small> : null}</div>
        <a className="cv-btn rv-press" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${place} no mapa`}>Mapa</a>
      </section>
      {moments.length > 0 && (
      <section className="cv-section" aria-labelledby="cv-prog-h">
        <div className="cv-section__h"><h2 id="cv-prog-h">Momentos</h2></div>
        <div className="cv-block">
            <ol className="cv-timeline">
              {moments.map((m, i) => (
                <li key={i} data-state={m.state} aria-current={m.state === "on" ? "step" : undefined}>
                  <time>{m.time}</time>
                  <span>{m.name}{m.state === "on" && <span className="rv-sr-only"> (agora)</span>}</span>
                </li>
              ))}
            </ol>
        </div>
      </section>
      )}
      <p className="cv-help" style={{ marginTop: "var(--space-4)", textAlign: "center" }}>Cada foto leva o momento em que foi tirada.</p>
    </CvScreen>
  );
}
