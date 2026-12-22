import type { ReactNode } from "react";

export type TipoSuperficie = "site" | "anfitriao" | "convidado";

/** Marca a área do app para tokens.css escolher o tema por `html:has()`: site claro, anfitrião conforme o aparelho, convidado escuro. Uma por página. */
export function Superficie({ tipo, children }: { tipo: TipoSuperficie; children: ReactNode }) {
  return <div data-superficie={tipo} style={{ display: "contents" }}>{children}</div>;
}
