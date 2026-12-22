"use client";
/* Painel-programacao.html (17f): mesmo markup da referência; dados reais por props (padrão = desenho). */
import { Icon } from "@/components/revela/Icon";
import { PainelFoot, ScreenHeader, RowAction, ScreenFoot, svgProps } from "../painel-ui";
import { TopoAba } from "../TopoAba";

export interface PainelProgramacaoProps {
  place?: string;
  moments?: { time: string; name: string }[];
  /** Salvar aparece só com alterações; `saving` troca o rótulo. */
  canSave?: boolean;
  saving?: boolean;
  error?: string;
  onBack?: () => void;
  onPlace?: (value: string) => void;
  onEdit?: (index: number) => void;
  onAdd?: () => void;
  onSave?: () => void;
}

export const PROGRAMACAO_REF = {
  place: "Espaço Vila Jardim, Cuiabá",
  moments: [
    { time: "16:30", name: "Cerimônia" }, { time: "17:30", name: "Fotos com os noivos" }, { time: "19:00", name: "Jantar" },
    { time: "21:00", name: "Primeira dança" }, { time: "22:30", name: "Bolo" }, { time: "23:00", name: "Pista até o fim" },
  ],
};

export function PainelProgramacao({ place = PROGRAMACAO_REF.place, moments = PROGRAMACAO_REF.moments, canSave = true, saving = false, error, onBack, onPlace, onEdit, onAdd, onSave }: PainelProgramacaoProps = {}) {
  const semHora = moments.length > 0 && moments.every((m) => !m.time);
  return (
    <>
    <div className="scr">
      <div className="safe">
        <ScreenHeader onBack={onBack} title="Programação" />
        <TopoAba rotulo="O que acontece na festa" icone="calendario" numero={String(moments.length)} titulo={moments.length === 1 ? "momento" : "momentos"}
          texto={semHora ? "Ponha os horários: os convidados veem na câmera e ninguém perde a hora do bolo." : "Os convidados veem os horários na câmera, e cada foto leva o momento em que foi tirada."} />
        <label className="prog-local">
          <b>Onde é a festa</b>
          <span className="rv-field">
            <svg {...svgProps} aria-hidden="true"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>
            <input defaultValue={onPlace ? undefined : place} value={onPlace ? place : undefined} onChange={onPlace ? (e) => onPlace(e.target.value) : undefined} maxLength={80} placeholder="Nome do lugar ou endereço" aria-label="Local" />
          </span>
        </label>
        <h2 className="rv-group-h">Momentos</h2>
        <div className="rv-group prog-lista">
          {moments.map((m, i) => (
            <RowAction key={`${m.time}-${m.name}-${i}`} onClick={onEdit ? () => onEdit(i) : undefined}>
              <span className={m.time ? "prog-hora" : "prog-hora prog-hora--falta"}>{m.time || "Pôr hora"}</span>
              <div className="rv-row__text">{m.name}</div>
              <span className="rv-row__end"><Icon name="lapis" decorative /></span>
            </RowAction>
          ))}
        </div>
        <button type="button" className="rv-btn rv-btn--block prog-mais" onClick={onAdd}>
          <svg {...svgProps} aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          Adicionar momento
        </button>
        {error && <p className="rv-caption" role="alert" style={{ color: "var(--danger)", marginTop: "8px" }}>{error}</p>}
        <div className="grow" />
        {(canSave || saving) && (
          <PainelFoot>
            <button type="button" className="rv-btn rv-btn--block rv-btn--primary" onClick={onSave} disabled={saving} aria-busy={saving || undefined}>
              {saving ? "Salvando…" : "Salvar programação"}
            </button>
          </PainelFoot>
        )}
      </div>
      <ScreenFoot />
    </div>
    </>
  );
}
