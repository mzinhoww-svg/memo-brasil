"use client";
/* Camera-nome.html (passo 2): mesmo markup da referência. O teclado do desenho é só ilustração: na rota real (`keyboard={false}`) vale o teclado nativo e a barra de ação toma o lugar dele. */
import type { Wrap } from "@/domain/options";
import { WizardSheet } from "../WizardSheet";

/** Faixa de baixo de cada embalagem (cor do fundo e do texto), para escrever o nome digitado por cima do texto de exemplo. */
const BAND: Record<Wrap, { bg: string; ink: string }> = {
  aniversario: { bg: "var(--wrap-aniversario-name-bg)", ink: "var(--wrap-aniversario-name-ink)" },
  casamento: { bg: "var(--wrap-casamento-name-bg)", ink: "var(--wrap-casamento-name-ink)" },
  festa: { bg: "var(--wrap-festa-name-bg)", ink: "var(--wrap-festa-name-ink)" },
  noite: { bg: "var(--wrap-noite-name-bg)", ink: "var(--wrap-noite-name-ink)" },
};

export interface CameraNomeProps {
  wrap?: Wrap; name?: string; suggestions?: string[]; error?: string; busy?: boolean;
  /** Mostra o teclado desenhado (só no desenho de referência). */
  keyboard?: boolean;
  onName?: (v: string) => void; onSuggest?: (v: string) => void; onBack?: () => void; onNext?: () => void;
}

const tecla = (d: string) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const letras = (l: string) => [...l].map((c) => <span key={c}>{c}</span>);
const TECLADO = (
  <div className="kb">
    <div className="r">{letras("QWERTYUIOP")}</div>
    <div className="r">{letras("ASDFGHJKL")}</div>
    <div className="r"><span className="wide">{tecla("M5 12h14M13 6l6 6-6 6")}</span>{letras("ZXCVBNM")}<span className="wide">{tecla("M15 18l-6-6 6-6")}</span></div>
    <div className="r"><span className="wide">123</span><span className="space">espaço</span><span className="ok">OK</span></div>
  </div>
);

export function CameraNome({ wrap = "casamento", name = "Ana & Leo", suggestions = ["Casamento de Ana & Leo", "A&L 14.03"], error, busy, keyboard = true, onName, onSuggest, onBack, onNext }: CameraNomeProps = {}) {
  const escrito = name.trim() || "Nome do evento";
  return (
    <WizardSheet step={2} title="Nome do evento" caption="Sai impresso na embalagem." onBack={onBack} onNext={onNext} busy={busy} stretch bar={keyboard ? TECLADO : undefined}>
      <div className="namepreview">
        <img src={`/revela/ref/rotulo-${wrap}.jpg`} alt="Embalagem com o nome do evento" />
        {/* o rótulo de casamento traz um casal de exemplo impresso: o nome digitado entra no lugar dele */}
        {wrap === "casamento" && <span className="namepreview__casal" aria-hidden="true"><b>{escrito}</b></span>}
        <span className="namepreview__band" aria-hidden="true" style={{ background: BAND[wrap].bg, color: BAND[wrap].ink }}>{escrito}</span>
      </div>
      <label className="rv-field">
        {tecla("M4 20h4L19 9l-4-4L4 16z")}
        <input value={name} maxLength={60} aria-label="Nome do evento" aria-invalid={error ? true : undefined} autoComplete="off" enterKeyHint="next"
          onChange={(e) => onName?.(e.target.value)} readOnly={!onName} />
      </label>
      {error && <p className="rv-caption" role="alert" style={{ color: "var(--danger)" }}>{error}</p>}
      <div className="row" role="group" aria-label="Sugestões de nome" style={{ gap: "8px", flexWrap: "wrap" }}>
        {suggestions.map((t) => (
          <button key={t} type="button" className={`chip${name === t ? " on" : ""}`} aria-pressed={name === t} style={{ border: 0, cursor: "pointer" }} onClick={() => onSuggest?.(t)}>{t}</button>
        ))}
      </div>
    </WizardSheet>
  );
}
