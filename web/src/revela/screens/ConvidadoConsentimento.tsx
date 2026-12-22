"use client";
/* Convidado-consentimento.html (20d): "Antes de fotografar", sobre o visor escurecido. As duas caixas são as duas
   confirmações do app (Termos de Uso e Política de Privacidade), cada uma junto da frase do desenho. */
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useOpen } from "@/lib/motion/use-motion";
import { CameraFrame, type CameraFrameProps } from "./CameraFrame";

export interface ConvidadoConsentimentoProps extends Omit<CameraFrameProps, "overlay" | "dim"> {
  /** [Termos de Uso, Política de Privacidade] */
  checked?: [boolean, boolean];
  onCheck?: (index: 0 | 1, value: boolean) => void;
  error?: string;
  onLater?: () => void;
  onAccept?: () => void;
  /** Aceite OPCIONAL e separado da busca facial (consentimento específico e destacado, LGPD art. 11). Só aparece para conta não anônima
      com a busca liberada; nasce desmarcado e recusar não muda nada na entrada. */
  face?: { checked: boolean; onCheck: (value: boolean) => void };
  /** Campanhas no WhatsApp (só quando a pessoa informou o número): autorização própria, nunca pré-marcada. */
  marketing?: { checked: boolean; onCheck: (value: boolean) => void };
}

const CHECK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
);

export function ConvidadoConsentimento({ checked = [true, true], onCheck, error, onLater, onAccept, face, marketing, left = 27, ...frame }: ConvidadoConsentimentoProps = {}) {
  const panel = useRef<HTMLDivElement>(null);
  const open = useOpen();
  useEffect(() => { panel.current?.focus({ preventScroll: true }); }, []);
  const rows = [
    <>Depois da revelação, minhas fotos aparecem no feed do evento, com meu nome. Li e aceito os Termos de Uso.</>,
    <>Os anfitriões podem esconder ou apagar qualquer foto ou comentário. Li a Política de Privacidade.</>,
  ];
  return (
    <CameraFrame
      left={left}
      {...frame}
      dim
      overlay={
        <div className="notice-wrap" style={{ top: "120px" }}>
          <div className="rv-notice rv-sheet-motion" data-open={open} ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="consent-titulo">
            <div className="rv-notice__body">
              <h3 id="consent-titulo">Antes de fotografar</h3>
              {rows.map((text, i) => (
                <label key={i} className="consent">
                  <input type="checkbox" checked={checked[i]} onChange={(e) => onCheck?.(i as 0 | 1, e.target.checked)} />
                  <i className={`cbx${checked[i] ? " on" : ""}`}>{CHECK}</i>
                  <span>{text}</span>
                </label>
              ))}
              {face && (
                <div className="consent-optional">
                  <p className="consent-optional__tag">Opcional · busca facial</p>
                  <label className="consent">
                    <input type="checkbox" checked={face.checked} onChange={(e) => face.onCheck(e.target.checked)} />
                    <i className={`cbx${face.checked ? " on" : ""}`}>{CHECK}</i>
                    <span>
                      Quero que o Revela encontre fotos em que eu apareço, em todos os eventos de que eu participar, usando uma selfie minha
                      (dado biométrico, guardado por até 12 meses; desligo quando quiser). Tenho 18 anos ou mais.{" "}
                      <Link href="/privacidade" className="link" target="_blank" rel="noopener">Como funciona</Link>
                    </span>
                  </label>
                </div>
              )}
              {marketing && (
                <div className="consent-optional">
                  <p className="consent-optional__tag">Opcional · novidades</p>
                  <label className="consent">
                    <input type="checkbox" checked={marketing.checked} onChange={(e) => marketing.onCheck(e.target.checked)} />
                    <i className={`cbx${marketing.checked ? " on" : ""}`}>{CHECK}</i>
                    <span>Quero receber novidades e ofertas do Revela no meu WhatsApp. Saio quando quiser, em Você.</span>
                  </label>
                </div>
              )}
              <p style={{ fontSize: "0.8125rem" }}>
                {"Leia os "}
                <Link href="/termos" className="link" target="_blank" rel="noopener">Termos</Link>
                {" e a "}
                <Link href="/privacidade" className="link" target="_blank" rel="noopener">Privacidade</Link>
                . Você pode apagar seus dados quando quiser.
              </p>
              {error && <p className="rv-field-erro" role="alert">{error}</p>}
            </div>
            <div className="rv-notice__actions">
              <button type="button" onClick={onLater}>Agora não</button>
              <button type="button" className="go" onClick={onAccept}>Aceitar</button>
            </div>
          </div>
        </div>
      }
    />
  );
}
