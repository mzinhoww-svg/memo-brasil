import type { ReactNode } from "react";

/** Pílula de 44px. Reação, filtro ou sugestão. O estado selecionado usa preenchimento, não só cor de borda. */
export function Chip({ pressed, count, onClick, children }: { pressed?: boolean; count?: number; onClick?: () => void; children: ReactNode }) {
  return (
    <button type="button" className="rv-chip rv-press" aria-pressed={pressed ?? false} onClick={onClick}>
      {children}
      {count !== undefined && count > 0 ? <>&nbsp;{count.toLocaleString("pt-BR")}</> : null}
    </button>
  );
}

export function Chips({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="rv-chips" role="group" aria-label={label}>
      {children}
    </div>
  );
}
