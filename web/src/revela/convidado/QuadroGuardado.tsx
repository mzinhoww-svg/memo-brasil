import { IcCadeado } from "./icons";

/** Foto que ainda está no filme: azul liso, cadeado e a palavra, número da pose e hora. Nada da foto real entra aqui, nem borrada nem em negativo. */
export function QuadroGuardado({ pose, hora }: { pose: number; hora?: string }) {
  return (
    <span className="quadro-guardado" role="img" aria-label={hora ? `Pose ${pose}, tirada às ${hora}, guardada` : `Pose ${pose}, guardada`}>
      <i className="quadro-guardado__lente" />
      <span className="quadro-guardado__meio" aria-hidden="true"><IcCadeado />Guardada</span>
      <span className="quadro-guardado__pe" aria-hidden="true"><b>{pose}</b>{hora && <span>{hora}</span>}</span>
    </span>
  );
}
