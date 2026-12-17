"use client";
/* Painel-convite-a5.html (17k): mesmo markup da referência; dados reais por props (padrão = desenho). */
import { ScreenHeader, QrSvg, ScreenFoot, svgProps, PainelFoot, useEmbedded } from "../painel-ui";

export interface PainelConviteA5Props {
  name?: string;
  date?: string;
  steps?: [string, string, string];
  code?: string;
  footer?: string;
  /** Matriz do QR real; ausente = o QR do desenho. */
  qr?: boolean[][];
  onBack?: () => void;
  onDownload?: () => void;
}

export const CONVITE_A5_REF = {
  name: "Ana & Leo", date: "14 de março de 2027", steps: ["1 · Aponte a câmera", "2 · Escreva seu nome", "3 · 36 poses suas"] as [string, string, string], code: "TX5EVGS6", footer: "As fotos revelam domingo, 15 de março, ao meio-dia.",
};

export function PainelConviteA5({ name = CONVITE_A5_REF.name, date = CONVITE_A5_REF.date, steps = CONVITE_A5_REF.steps, code = CONVITE_A5_REF.code, footer = CONVITE_A5_REF.footer, qr, onBack, onDownload }: PainelConviteA5Props = {}) {
  // no quadro do painel o botão principal fica no rodapé fixo, fora do convite (A4 da auditoria)
  const embedded = useEmbedded();
  const download = (
    <button type="button" className="rv-btn rv-btn--block rv-btn--primary" style={embedded ? undefined : { "flex": "1" }} onClick={onDownload}>
      <svg {...svgProps}>
        <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
      </svg>
      Baixar QR code
    </button>
  );
  return (
    <>
    <div className="scr">
      <div className="safe">
        <ScreenHeader onBack={onBack} title="Convite A5" />
        <div className="grow a5-stage" style={{ "display": "flex", "alignItems": "center", "justifyContent": "center" }}>
          <div className="a5">
            <div className="row" style={{ "gap": "8px", "justifyContent": "center" }}>
              <svg width="22" height="22" viewBox="0 0 64 64" aria-hidden="true">
                <rect width="64" height="64" rx="16" fill="var(--on-paper)" />
                <path d="M14 34.5a18 18 0 0 0 36 0z" fill="var(--revela)" />
                <path d="M15 29.5a17 17 0 0 1 34 0z" fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
              </svg>
              <span style={{ "font": "400 0.9375rem/1 var(--font-display)" }}>
                revela
              </span>
            </div>
            <div className="a5-t">
              {name}
            </div>
            <div className="a5-s">
              {date}
            </div>
            <p className="a5-p">
              Fotografe a festa com a nossa câmera descartável.
            </p>
            <div style={{ "display": "flex", "justifyContent": "center" }}>
              <QrSvg size={128} modules={qr} />
            </div>
            <div className="a5-steps">
              <span>
                {steps[0]}
              </span>
              <span>
                {steps[1]}
              </span>
              <span>
                {steps[2]}
              </span>
            </div>
            <div className="a5-code">
              {"ou entre com o código "}
              <b>
                {code}
              </b>
            </div>
            <div className="a5-f">
              {footer}
            </div>
          </div>
        </div>
        {embedded ? <PainelFoot>{download}</PainelFoot> : <div className="row" style={{ "gap": "8px", "marginTop": "16px" }}>{download}</div>}
      </div>
      <ScreenFoot />
    </div>
    </>
  );
}
