import type { Wrap } from "@/domain/options";

/** Câmera 3D da embalagem sem a borda vazia do arquivo: a câmera ocupa só 59% da largura e 37% da altura do render. */
export function CamRecorte({ wrap, alt = "", className = "" }: { wrap: Wrap; alt?: string; className?: string }) {
  return (
    <span className={`cam-recorte ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- render 3D do kit */}
      <img src={`/revela/3d/cam-${wrap}-960.webp`} srcSet={`/revela/3d/cam-${wrap}-640.webp 640w, /revela/3d/cam-${wrap}-960.webp 960w`} sizes="480px" alt={alt} />
    </span>
  );
}

/** Espaço que sobra entre o texto e os botões: a câmera aparece só quando há altura para ela (com o teclado aberto, some). */
export const CamVao = ({ wrap }: { wrap: Wrap }) => <div className="cam-vao"><CamRecorte wrap={wrap} /></div>;
