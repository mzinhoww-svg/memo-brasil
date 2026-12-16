"use client";
import type { ReactNode } from "react";
import { CvScreen, type CvTabBarProps } from "./CvShell";
import { IcAviso, IcBaixar, IcEmail, IcLixeira, IcRosto, IcSeta, IcVoltar } from "./icons";

export interface CvVoceProps {
  tabs: CvTabBarProps;
  revealLine: string;
  name: string;
  avatar: string;
  /** "Convidado de Ana & Leo · Mesa 7" */
  sub: string;
  used: number;
  total: number | null;
  /** controles reais (aviso, e-mail, WhatsApp) entram aqui; sem eles, linhas de desenho */
  notify?: ReactNode;
  onEmail?: () => void;
  onDownload?: () => void;
  onLeave?: () => void;
  onDelete?: () => void;
  emailLabel?: string;
  face?: string;
}

function Row({ icon, label, detail, onClick, danger }: { icon?: ReactNode; label: string; detail?: string; onClick?: () => void; danger?: boolean }) {
  return (
    <button type="button" className="cv-row rv-press" onClick={onClick} style={danger ? { color: "var(--danger)" } : undefined}>
      {icon && <span className="cv-row__icon">{icon}</span>}
      <span className="cv-row__text"><span>{label}</span>{detail && <small>{detail}</small>}</span>
      <span className="cv-row__chev"><IcSeta /></span>
    </button>
  );
}

/** Você: o ÚNICO lugar das ações pessoais (avisos, e-mail, busca por rosto, seus dados, sair). A programação mora na Festa. Lista agrupada, 56px por linha. */
export function CvVoce(p: CvVoceProps) {
  const pct = p.total ? Math.min(100, Math.round((p.used / p.total) * 100)) : 0;
  return (
    <CvScreen title="Você." sub={<b>{p.revealLine}</b>} tabs={p.tabs} id="cv-voce-titulo">
      <div className="cv-block" style={{ display: "flex", alignItems: "center", gap: "var(--space-4)" }}>
        <span className="cv-avatar" style={{ width: 56, height: 56, fontSize: "1.5rem" }} aria-hidden="true">{p.avatar}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ font: "400 1.5625rem/1.1 var(--font-display)" }}>{p.name}</div>
          <div className="cv-label" style={{ marginTop: 4 }}>{p.sub}</div>
        </div>
      </div>
      {p.total !== null && (
        <div className="cv-block">
          <div className="cv-section__h" style={{ marginBottom: "var(--space-2)" }}><span className="cv-label">Poses usadas</span><b className="cv-num">{p.used} de {p.total}</b></div>
          <div role="progressbar" aria-label="Poses usadas" aria-valuemin={0} aria-valuemax={p.total} aria-valuenow={p.used} style={{ height: 6, borderRadius: 3, background: "var(--surface-3)", overflow: "hidden" }}>
            <span style={{ display: "block", height: "100%", width: `${pct}%`, background: "var(--champanhe)" }} />
          </div>
        </div>
      )}
      <div className="cv-section">
        <h2 className="cv-label" style={{ margin: "0 0 var(--space-2) var(--space-4)" }}>Avisos</h2>
        <div className="cv-list">
          {p.notify ?? <Row icon={<IcAviso />} label="Avisar quando revelar" detail="No celular e por e-mail" />}
          <Row icon={<IcEmail />} label="E-mail do aviso" detail={p.emailLabel ?? "Adicionar e-mail"} onClick={p.onEmail} />
          {p.face && <Row icon={<IcRosto />} label="Busca por rosto" detail={p.face} />}
        </div>
      </div>
      <div className="cv-section">
        <h2 className="cv-label" style={{ margin: "0 0 var(--space-2) var(--space-4)" }}>Seus dados</h2>
        <div className="cv-list">
          <Row icon={<IcBaixar />} label="Baixar minhas fotos" onClick={p.onDownload} />
          <Row icon={<IcVoltar />} label="Sair deste evento" detail="Suas fotos continuam no evento" onClick={p.onLeave} />
          <Row icon={<IcLixeira />} label="Apagar meus dados" onClick={p.onDelete} danger />
        </div>
      </div>
    </CvScreen>
  );
}
