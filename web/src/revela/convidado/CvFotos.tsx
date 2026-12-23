"use client";
import { useState, type ReactNode } from "react";
import { CvScreen, CvSegmented, type CvTabBarProps } from "./CvShell";
import { Mascote } from "../Mascote";
import { CvPrint, type CvPhoto } from "./CvPrint";
import { FaseTag } from "@/components/revela/FaseTag";
import { QuadroGuardado } from "./QuadroGuardado";
import { IcRolo, IcRosto } from "./icons";

export type CvFotosSeg = "tirei" | "apareco";

export interface CvFotosProps {
  tabs: CvTabBarProps;
  /** P2 */
  revealLine: string;
  revealed: boolean;
  /** o anfitrião vê antes da hora: a etiqueta continua "No filme" */
  guardada?: boolean;
  /** poses usadas e total (null = sem limite) */
  used: number;
  total: number | null;
  /** antes da revelação: só os horários das poses */
  takenAt: string[];
  /** depois da revelação: as fotos da pessoa */
  mine: CvPhoto[];
  /** busca por rosto ligada para o evento: mostra o segmento "Em que apareço" */
  face?: { state: "desligada" | "sem-selfie" | "pronta"; photos: CvPhoto[]; onSetup?: () => void } | null;
  onOpen: (id: string) => void;
  onRoll?: () => void;
  initial?: CvFotosSeg;
  /** quando a pessoa ainda pode fotografar */
  canShoot: boolean;
  extra?: ReactNode;
}

/** Fotos (P3): uma aba com "Que eu tirei" e, com a busca por rosto ligada, "Em que apareço". Estrutura dominante: a grade de impressões. */
export function CvFotos(p: CvFotosProps) {
  const [seg, setSeg] = useState<CvFotosSeg>(p.initial ?? "tirei");
  const left = p.total === null ? null : Math.max(0, p.total - p.used);
  const sub = p.total === null ? `${p.used} ${p.used === 1 ? "pose tirada" : "poses tiradas"}` : `${p.used} de ${p.total} poses · ${left === 1 ? "sobra 1" : `sobram ${left}`}`;
  return (
    <CvScreen title="Fotos." sub={<><FaseTag fase={p.revealed && !p.guardada ? "revelada" : "guardada"} /> <b>{p.revealLine}</b><br /><span className="cv-num">{sub}</span></>} tabs={p.tabs} id="cv-fotos-titulo">
      {p.face && (
        <CvSegmented<CvFotosSeg> label="Quais fotos" value={seg} onChange={setSeg} items={[{ id: "tirei", label: "Que eu tirei" }, { id: "apareco", label: "Em que apareço" }]} />
      )}
      <div className="cv-section" style={{ marginTop: p.face ? "var(--space-5)" : 0 }} role={p.face ? "tabpanel" : undefined}>
        {seg === "tirei" ? <Tirei {...p} /> : <Apareco face={p.face!} revealed={p.revealed} onOpen={p.onOpen} />}
      </div>
      {seg === "tirei" && p.onRoll && p.canShoot && (
        <button type="button" className="cv-btn cv-btn--block rv-press" style={{ marginTop: "var(--space-6)" }} onClick={p.onRoll}><IcRolo />Enviar do rolo da câmera</button>
      )}
      {p.extra}
    </CvScreen>
  );
}

function Tirei(p: CvFotosProps) {
  if (!p.revealed) {
    if (p.takenAt.length === 0) return <div className="cv-empty"><Mascote nome="guardada" largura={200} /><h3>Nenhuma pose ainda.</h3><p>Cada foto que você tirar aparece aqui, guardada até a revelação.</p></div>;
    return (
      <>
        <p className="cv-label" style={{ marginBottom: "var(--space-3)" }}>Você vê na revelação, junto com todo mundo.</p>
        <ul className="quadros" role="list" aria-label="Suas poses">
          {p.takenAt.map((t, i) => <li key={i}><QuadroGuardado pose={i + 1} hora={t} /></li>)}
        </ul>
      </>
    );
  }
  if (p.mine.length === 0) return <div className="cv-empty"><Mascote nome="revelada" largura={180} /><h3>Você não tirou fotos.</h3><p>As fotos de todo mundo estão na aba Festa.</p></div>;
  return (
    <ul className="cv-grid" role="list" aria-label="Suas fotos">
      {p.mine.map((x, i) => <li key={x.id} style={{ listStyle: "none" }}><CvPrint id={x.id} src={x.thumb} alt={`Abrir sua ${x.pose}`} capLeft={x.stamp.split("· ")[1] ?? ""} onOpen={() => p.onOpen(x.id)} flat eager={i < 9} /></li>)}
    </ul>
  );
}

function Apareco({ face, revealed, onOpen }: { face: NonNullable<CvFotosProps["face"]>; revealed: boolean; onOpen: (id: string) => void }) {
  if (face.state !== "pronta") {
    return (
      <div className="cv-block cv-empty">
        <span className="cv-note__icon" style={{ margin: "0 auto var(--space-3)", width: 44, height: 44 }}><IcRosto /></span>
        <h3>{face.state === "desligada" ? "Ache as fotos em que você aparece." : "Falta a sua selfie."}</h3>
        <p>{face.state === "desligada" ? "Com uma selfie, o Revela sugere as fotos dos outros em que você pode aparecer. Ninguém mais vê a sua selfie, e você desliga quando quiser." : "Escolha uma selfie e procuramos você neste e nos próximos eventos."}</p>
        {face.onSetup && <button type="button" className="cv-btn rv-press" onClick={face.onSetup}>{face.state === "desligada" ? "Ligar a busca" : "Tirar selfie"}</button>}
      </div>
    );
  }
  if (!revealed) return <div className="cv-empty"><Mascote nome="dormindo" largura={190} /><h3>Na revelação.</h3><p>As fotos em que você aparece chegam aqui quando o filme for revelado.</p></div>;
  if (face.photos.length === 0) return <div className="cv-empty"><h3>Nenhuma ainda.</h3><p>Quando a busca achar você numa foto revelada, ela aparece aqui. Sugestão automática: pode não ser você.</p></div>;
  return (
    <ul className="cv-grid" role="list" aria-label="Fotos em que você aparece">
      {face.photos.map((x, i) => <li key={x.id} style={{ listStyle: "none" }}><CvPrint id={x.id} src={x.thumb} alt={`Abrir a foto de ${x.author} em que você aparece`} capRight={x.author} onOpen={() => onOpen(x.id)} flat eager={i < 9} /></li>)}
    </ul>
  );
}
