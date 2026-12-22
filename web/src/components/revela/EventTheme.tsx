import type { ReactNode } from "react";
import { wrapOf, type CameraStyle } from "@/domain/options";
import type { Fase } from "@/domain/reveal";

/**
 * Veste os filhos com a embalagem da câmera do evento (`data-wrap`) e com a fase dele (`data-fase`: azul com as fotos guardadas, laranja
 * depois). A embalagem só pinta a câmera impressa; o resto da tela segue a fase.
 */
export function EventTheme({ wrap, fase, children, className }: { wrap?: CameraStyle | null; fase: Fase; children: ReactNode; className?: string }) {
  return (
    <div data-wrap={wrapOf(wrap)} data-fase={fase} className={className}>
      {children}
    </div>
  );
}
