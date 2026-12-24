"use client";
/* Camera-data.html (passo 3): mesmo markup e classes da referência; dados reais por props (padrão = desenho). */
import { useEffect, useRef } from "react";
import { WizardSheet } from "../WizardSheet";

const CAL = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </svg>
);
const CLOCK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
const CHEV = (
  <span className="rv-row__end">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6l6 6-6 6" />
    </svg>
  </span>
);

export interface FestaCamposProps {
  date: string; start: string; end: string; dayLabel: string; endLabel: string; minDate?: string;
  onDate?: (v: string) => void; onStart?: (v: string) => void; onEnd?: (v: string) => void;
}

/** Dia, começo e fim da festa: os mesmos campos no assistente e em Ajustes. */
export function FestaCampos({ date, start, end, dayLabel, endLabel, minDate, onDate, onStart, onEnd }: FestaCamposProps) {
  return (
    <div className="rv-group">
      <PickRow on icon={CAL} meta="Dia" text={dayLabel} type="date" value={date} label="Dia" onChange={onDate} min={minDate} />
      <PickRow icon={CLOCK} meta="Começa" text={start} type="time" value={start} label="Começa" onChange={onStart} />
      <PickRow icon={CLOCK} meta="Termina" text={endLabel} type="time" value={end} label="Termina" onChange={onEnd} />
    </div>
  );
}

const WHEN = [["hoje", "É hoje"], ["outro", "Outro dia"]] as const;

export interface CameraDataProps {
  /** "É hoje" ou "Outro dia"; sem escolha, os campos ainda não aparecem. `undefined` só pelo desenho de referência. */
  when?: "hoje" | "outro" | null;
  onWhen?: (v: "hoje" | "outro") => void;
  /** Valores dos campos (aaaa-mm-dd / HH:MM) e rótulos prontos. */
  date?: string; start?: string; end?: string;
  dayLabel?: string; endLabel?: string; cityLabel?: string;
  error?: string; busy?: boolean;
  onDate?: (v: string) => void; onStart?: (v: string) => void; onEnd?: (v: string) => void;
  onBack?: () => void; onNext?: () => void;
  /** Hora mínima do campo de dia (aaaa-mm-dd). */
  minDate?: string;
}

function PickRow({ icon, meta, text, type, value, label, onChange, min, on }: { icon: React.ReactNode; meta: string; text: string; type: "date" | "time"; value: string; label: string; onChange?: (v: string) => void; min?: string; on?: boolean }) {
  // O campo nativo cobre a linha inteira e recebe o toque de verdade: no iPhone o seletor abre pelo próprio campo
  // (showPicker/click programático não funcionam lá); nos navegadores de computador, showPicker abre o calendário.
  const openPicker = (el: HTMLInputElement) => { try { el.showPicker?.(); } catch { /* o toque no campo já abre o seletor nativo */ } };
  return (
    <div className={`rv-row${on ? " wrow-on" : ""}`} style={{ cursor: "pointer", position: "relative" }}>
      {icon}
      <div className="rv-row__text">
        <span className="rv-row__meta">{meta}</span>
        {text}
      </div>
      {CHEV}
      <input type={type} value={value} min={min} aria-label={label} onClick={(e) => openPicker(e.currentTarget)} onChange={(e) => onChange?.(e.target.value)}
        style={{ position: "absolute", inset: 0, opacity: 0, width: "100%", height: "100%", cursor: "pointer", font: "inherit", fontSize: "1rem" }} />
    </div>
  );
}

export function CameraData({
  date = "2027-03-14", start = "16:30", end = "02:00", dayLabel = "sábado, 14 de março de 2027", endLabel = "02:00 · domingo, 15 de março", cityLabel = "Cuiabá",
  when = "outro", error, busy, onWhen, onDate, onStart, onEnd, onBack, onNext, minDate,
}: CameraDataProps = {}) {
  const grupo = useRef<HTMLDivElement>(null);
  useEffect(() => { if (error && !when) grupo.current?.querySelector("button")?.focus(); }, [error, when]);
  return (
    <WizardSheet step={3} title="Quando é a festa?" caption="A câmera fecha no fim da festa. Antes disso, dá para entrar e testar." onBack={onBack} onNext={onNext} busy={busy}>
      {when && (
        <div className="wz-palco wz-abre" data-fase="guardada">
          <span>Câmera aberta</span>
          <b>{start} às {end}</b>
          <span>{dayLabel}</span>
        </div>
      )}
      <div style={{ alignSelf: "stretch" }}>
        <div ref={grupo} className="rv-choices" style={{ gridTemplateColumns: "1fr 1fr" }} role="radiogroup" aria-label="A festa é hoje ou em outro dia?">
          {WHEN.map(([id, label]) => (
            <button key={id} type="button" role="radio" aria-checked={when === id} className={`rv-choice${when === id ? " rv-choice--on" : ""}`} onClick={() => onWhen?.(id)}>{label}</button>
          ))}
        </div>
        {when && <div style={{ marginTop: "12px" }}><FestaCampos {...{ date, start, end, dayLabel, endLabel, minDate, onDate, onStart, onEnd }} /></div>}
        {error && <p className="rv-caption" role="alert" style={{ marginTop: "10px", color: "var(--danger)" }}>{error}</p>}
        {when && <p className="rv-caption" style={{ marginTop: "10px" }}>Horário de {cityLabel}. Dá para mudar depois nos ajustes.</p>}
      </div>
    </WizardSheet>
  );
}
