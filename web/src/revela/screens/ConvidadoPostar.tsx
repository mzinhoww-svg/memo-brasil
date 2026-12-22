"use client";
/* Gerado de design-system/revela/html/Convidado-postar.html por scripts/html-to-tsx.mjs. Markup, classes, textos e estilos inline = referência. */
/** `enviando`: subindo agora · `ok`: já está no filme · `erro`: não subiu (dá para tentar de novo) */
export type RoloEnvio = "fila" | "enviando" | "ok" | "erro";
export interface RoloItem { src: string; on: boolean; state?: RoloEnvio }
export interface RoloProps {
  /** limite de fotos por pessoa (texto do subtítulo); `null` = livre */
  perPerson?: number | null;
  /** quantas ainda cabem no rolo (teto da seleção) */
  cap?: number;
  items?: RoloItem[];
  busy?: boolean;
  /** texto do botão no lugar do padrão (progresso, nova tentativa, pronto) */
  sendLabel?: string;
  /** linha de status acima do botão (ex.: "3 de 7 enviadas") */
  status?: string;
  /** todas enviadas: o botão some e fica a confirmação */
  done?: boolean;
  onToggle?: (i: number) => void;
  onSend?: () => void;
  onClose?: () => void;
}
const DEFAULT_ITEMS: RoloItem[] = ["sc-brinde", "sc-bolo-natural", "sc-baloes", "sc-pista", "sc-maquina", "sc-aliancas", "sc-bolo", "sc-pista", "sc-brinde"].map((n, i) => ({ src: `/revela/ref/${n}.jpg`, on: i === 0 || i === 2 || i === 8 }));

export function ConvidadoPostar({ perPerson = 10, cap = 10, items = DEFAULT_ITEMS, busy = false, sendLabel, status, done = false, onToggle, onSend, onClose }: RoloProps = {}) {
  const n = items.filter((x) => x.on).length;
  return (
    <>
    <div className="scr sheet-scr">
      <div className="sheet-full" style={{ "top": "50px" }}>
        <button type="button" className="rv-sheet__grab" aria-hidden="true" tabIndex={-1} onClick={onClose} style={{ border: 0, padding: 0, cursor: "pointer" }} />
        <div className="row between">
          <div>
            <h1 className="rv-title">
              Do rolo da câmera
            </h1>
            <p className="rv-caption" style={{ "marginTop": "4px" }}>
              {perPerson === null ? "O anfitrião liberou fotos sem limite por pessoa." : `O anfitrião liberou até ${perPerson} ${perPerson === 1 ? "foto" : "fotos"} por pessoa.`}
            </p>
          </div>
          <div className="row" style={{ gap: "8px", alignItems: "center" }}>
            <span className="rv-stamp" style={{ "fontSize": "0.8125rem" }}>{`${n}/${cap}`}</span>
            {/* A10: fechar com uma mão, alvo de 44px (a alça fica só como desenho) */}
            <button type="button" className="rv-icon-btn rv-press" aria-label="Fechar" onClick={onClose}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
        </div>
        <div className="pickgrid">
          {items.map((it, i) => (
            <div key={i} className={`pick${it.on ? " on" : ""}`} role="checkbox" aria-checked={it.on} aria-label={`Foto ${i + 1}`} tabIndex={0} onClick={() => onToggle?.(i)} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); onToggle?.(i); } }}>
              <img src={it.src} alt="" />
              {it.state === "enviando" && (
                <span className="pick-st" role="status" aria-label="Enviando"><span className="pick-spin" aria-hidden />Enviando</span>
              )}
              {it.state === "fila" && <span className="pick-st pick-st--fila">Na fila</span>}
              {it.state === "erro" && <span className="pick-st pick-st--erro">Não subiu</span>}
              {it.state === "ok" ? (
                <i className="pick-ok" aria-label="Enviada">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                </i>
              ) : it.on && it.state !== "enviando" && (
                <i>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                </i>
              )}
            </div>
          ))}
        </div>
        <p className="rv-caption" style={{ "marginTop": "12px" }}>
          Elas recebem o mesmo filme e ficam guardadas até a revelação.
        </p>
        <div className="grow" />
        {status && <p className="rv-caption pick-status" role="status" aria-live="polite">{status}</p>}
        <button type="button" className="rv-btn rv-btn--block rv-btn--primary" aria-disabled={done || n === 0 || busy} aria-busy={busy || undefined} onClick={() => { if (!done && n > 0 && !busy) onSend?.(); }}>
          {sendLabel ?? (busy ? "Enviando…" : `Enviar ${n} ${n === 1 ? "foto" : "fotos"}`)}
        </button>
      </div>
      <div className="home-ind" />
    </div>
    </>
  );
}
