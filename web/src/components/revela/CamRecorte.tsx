import type { Wrap } from "@/domain/options";
import { pelucia } from "./pelucia";

/** Pelúcia da embalagem, na largura de quem a recebe. */
export function CamRecorte({ wrap, alt = "" }: { wrap: Wrap; alt?: string }) {
  return (
    <span className="cam-recorte">
      {/* eslint-disable-next-line @next/next/no-img-element -- pelúcia da turma, WebP até 60 KB */}
      <img src={pelucia(wrap)} alt={alt} />
    </span>
  );
}

/** Espaço que sobra entre o texto e os botões: a câmera aparece só quando há altura para ela (com o teclado aberto, some). */
export const CamVao = ({ wrap }: { wrap: Wrap }) => <div className="cam-vao"><CamRecorte wrap={wrap} /></div>;
