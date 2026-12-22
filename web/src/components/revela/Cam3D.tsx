"use client";
import { useRef, type CSSProperties } from "react";
import { usePouso } from "@/lib/motion/voo-mascote";
import { useFlipSrc, useTilt } from "@/lib/motion/use-motion";

/** Imagem 3D da câmera com o movimento do kit: entra com `rv-cam-in`, flutua parada com `rv-float`, inclina com o dedo (`tilt`)
 *  e, com `flip`, gira na troca de embalagem (`flipWrap`). Camadas separadas, para as transformações não se atropelarem. */
export function Cam3D({ src, alt, width, flip = false }: { src: string; alt: string; width: number; flip?: boolean }) {
  const img = useRef<HTMLImageElement>(null);
  useTilt(img);
  usePouso(img);
  const flipped = useFlipSrc(img, src);
  // o render da pasta 3d tem borda vazia: cresce para a câmera ficar do tamanho pedido
  const tamanho = src.includes("/revela/3d/")
    ? { className: "cam3d-render", style: { "--larga": `min(${Math.round(width * 1.55)}px, 150vw)` } as CSSProperties }
    : { style: { width: `${width}px` } };
  return (
    <div className="rv-cam3d rv-cam-in" data-testid="cam3d">
      <div className="rv-float">
        {/* eslint-disable-next-line @next/next/no-img-element -- render 3D do kit, WebP responsivo */}
        <img ref={img} src={flip ? flipped : src} alt={alt} {...tamanho} />
      </div>
    </div>
  );
}
