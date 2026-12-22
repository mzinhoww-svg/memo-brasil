"use client";
/* eslint-disable @next/next/no-img-element -- fotos locais vêm de blob URLs e as do servidor de URLs assinadas; next/image não se aplica */
import { useState } from "react";
import { IcCadeado } from "./icons";

export interface CvPhoto {
  id: string;
  /** miniatura (grade, lista) */
  thumb: string;
  /** inteira (foto aberta) */
  full: string;
  author: string;
  avatar: string;
  /** "pose 19 de 27" */
  pose: string;
  /** carimbo: "'27 03 14 · 22:41" */
  stamp: string;
  /** "Primeira dança" */
  moment?: string;
  caption?: string;
  likes: number;
  comments: number;
  liked: boolean;
  /** virada da revelação: chega coberta de azul e com cadeado, e a animação descobre a foto */
  veiled?: boolean;
}

/**
 * Foto impressa: papel com borda, proporção 3:4 reservada (nada pula quando a imagem chega), entrada com fade.
 * O quadro é neutro enquanto a imagem não chega. Foto guardada não passa por aqui (ver `QuadroGuardado`).
 * `veiled` só existe depois da revelação: a foto já pode ser vista e está inteira debaixo do azul, que sai de cima dela.
 */
export function CvPrint({ id, src, alt, capLeft, capRight, onOpen, flat, eager, veiled, develop }: { id?: string; src?: string; alt: string; capLeft?: string; capRight?: string; onOpen?: () => void; flat?: boolean; eager?: boolean; veiled?: boolean; develop?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const body = (
    <>
      <span className="cv-print__img" data-cv-photo={id}>
        {src && <img src={src} alt={onOpen ? "" : alt} loading={eager ? "eager" : "lazy"} decoding="async" className={develop ? "rv-develop" : undefined} data-loaded={loaded} onLoad={() => setLoaded(true)} ref={(el) => { if (el?.complete && el.naturalWidth > 0 && !loaded) setLoaded(true); }} />}
        {veiled && <span className="rvm-lock cv-print__veu"><IcCadeado /></span>}
      </span>
      {(capLeft || capRight) && <span className="cv-print__cap" aria-hidden="true"><span>{capLeft}</span>{capRight && <span>{capRight}</span>}</span>}
    </>
  );
  const cls = `cv-print${flat ? " cv-print--flat" : ""}`;
  return onOpen ? (
    <button type="button" className={`${cls} rv-press`} onClick={onOpen} aria-label={alt}>{body}</button>
  ) : (
    <span className={cls} style={{ cursor: "default" }}>{body}</span>
  );
}
