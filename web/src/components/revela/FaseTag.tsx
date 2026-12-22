import { isRevealed, type MemoEvent } from "@/domain/event";
import { Icon } from "./Icon";

/** Cor da fase (`data-fase`): azul enquanto as fotos estão guardadas, laranja depois. Quem não usa revelação nunca é azul. */
export type FaseDaCor = "guardada" | "revelada";

export const faseDe = (event: Pick<MemoEvent, "revealEnabled" | "revealAt" | "revealedAt">, now: number): FaseDaCor =>
  isRevealed(event, now) ? "revelada" : "guardada";

/** Ícone que acompanha a cor: cadeado na guardada, foto na revelada. */
export const FaseIcone = ({ fase, size = 18 }: { fase: FaseDaCor; size?: number }) => <Icon name={fase === "guardada" ? "cadeado" : "imagem"} decorative size={size} />;

/** Etiqueta de fase: a cor nunca aparece sem o ícone e a palavra. */
export function FaseTag({ fase, children }: { fase: FaseDaCor; children?: string }) {
  return (
    <span className="fase-tag" data-fase={fase}>
      <FaseIcone fase={fase} size={16} />
      {children ?? (fase === "guardada" ? "Guardada" : "Revelada")}
    </span>
  );
}
