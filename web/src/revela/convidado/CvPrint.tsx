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
  /** virada da revelação: chega borrada e com cadeado, e a animação troca pela real */
  veiled?: boolean;
}

/**
 * Foto impressa: papel com borda, proporção 3:4 reservada (nada pula quando a imagem chega), entrada com fade.
 * O quadro é neutro enquanto a imagem não chega; `locked` e `veiled` põem o azul de foto guardada e o cadeado.
 */
export function CvPrint({ id, src, alt, capLeft, capRight, onOpen, locked, flat, eager, veiled, develop }: { id?: string; src?: string; alt: string; capLeft?: string; capRight?: string; onOpen?: () => void; locked?: boolean; flat?: boolean; eager?: boolean; veiled?: boolean; develop?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const body = (
    <>
      <span className="cv-print__img" data-cv-photo={id}>
        {src && <img src={src} alt={onOpen ? "" : alt} loading={eager ? "eager" : "lazy"} decoding="async" className={veiled ? "rv-blurred" : develop ? "rv-develop" : undefined} data-loaded={loaded} onLoad={() => setLoaded(true)} ref={(el) => { if (el?.complete && el.naturalWidth > 0 && !loaded) setLoaded(true); }} />}
        {locked && <span className="cv-print__lock"><IcCadeado /></span>}
        {veiled && <span className="rvm-lock" style={{ inset: 0 }}><IcCadeado /></span>}
      </span>
      {(capLeft || capRight) && <span className="cv-print__cap" aria-hidden="true"><span>{capLeft}</span>{capRight && <span>{capRight}</span>}</span>}
    </>
  );
  const cls = `cv-print${flat ? " cv-print--flat" : ""}${locked || veiled ? " cv-print--guardada" : ""}`;
  return onOpen ? (
    <button type="button" className={`${cls} rv-press`} onClick={onOpen} aria-label={alt}>{body}</button>
  ) : (
    <span className={cls} role={locked ? "img" : undefined} aria-label={locked ? alt : undefined} style={{ cursor: "default" }}>{body}</span>
  );
}
