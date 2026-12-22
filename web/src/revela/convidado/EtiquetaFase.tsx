import type { Fase } from "@/domain/reveal";
import { IcCadeado, IcFesta } from "./icons";

/** Fase do evento em campo cheio: cor, ícone e palavra juntos, para a cor nunca ser o único sinal. */
export function EtiquetaFase({ fase }: { fase: Fase }) {
  return (
    <span className={`etiqueta-fase etiqueta-fase--${fase}`} data-testid="etiqueta-fase">
      {fase === "guardada" ? <><IcCadeado /><span>No filme</span></> : <><IcFesta /><span>Reveladas</span></>}
    </span>
  );
}
