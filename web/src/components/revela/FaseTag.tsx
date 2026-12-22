import type { Fase } from "@/domain/reveal";
import { Icon } from "./Icon";

/** Ícone que acompanha a cor: cadeado na guardada, foto na revelada. */
export const FaseIcone = ({ fase, size = 18 }: { fase: Fase; size?: number }) => <Icon name={fase === "guardada" ? "cadeado" : "imagem"} decorative size={size} />;

/** Etiqueta de fase: a cor nunca aparece sem o ícone e a palavra. */
export function FaseTag({ fase, children }: { fase: Fase; children?: string }) {
  return (
    <span className="fase-tag" data-fase={fase} data-testid="etiqueta-fase">
      <FaseIcone fase={fase} size={16} />
      {children ?? (fase === "guardada" ? "No filme" : "Reveladas")}
    </span>
  );
}
