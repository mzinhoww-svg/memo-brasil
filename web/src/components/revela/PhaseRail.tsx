/* Linha das fases do evento (P1 da auditoria): cada fase com um carimbo curto, a atual marcada com aria-current="step". Estilos em styles/painel-fases.css. */
import "@/styles/painel-fases.css";

export interface PhaseRailProps {
  /** Nomes das fases, na ordem. */
  fases: string[];
  /** Carimbo curto de cada fase (ex.: "SÁB 16:30"). */
  marcos: string[];
  /** Índice da fase atual. */
  atual: number;
  label?: string;
}

export function PhaseRail({ fases, marcos, atual, label = "Fases do evento" }: PhaseRailProps) {
  return (
    <ol className="dz-rail" aria-label={label}>
      {fases.map((nome, i) => (
        <li key={nome} className={`dz-rail__f${i < atual ? " is-done" : ""}${i === atual ? " is-now" : ""}`} aria-current={i === atual ? "step" : undefined}>
          <i aria-hidden="true" />
          <b>{nome}</b>
          <span className="dz-rail__m">{marcos[i]}</span>
          {i === atual && <span className="rv-sr-only"> (fase atual)</span>}
        </li>
      ))}
    </ol>
  );
}
