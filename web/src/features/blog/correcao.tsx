"use client";

import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { DEFAULT_SITE_ORIGIN } from "@/lib/site";
import { corrigirImagem, type Correcoes } from "./tipos";

/** Correções de auditoria do Sorank nas páginas fixas do site. Fora de uma página corrigida, tudo sai como está no código. */
const Correcao = createContext<Pick<Correcoes, "h1" | "images">>({});

export function CorrecaoProvider({ h1, images, children }: Pick<Correcoes, "h1" | "images"> & { children: ReactNode }) {
  return <Correcao value={{ h1, images }}>{children}</Correcao>;
}

/** O `<h1>` de uma página pública. */
export function H1Site({ children, ...props }: ComponentProps<"h1">) {
  const { h1 } = useContext(Correcao);
  return <h1 {...props}>{h1 ?? children}</h1>;
}

/** `<img>` de uma página pública: a auditoria pode trocar o texto alternativo ou o arquivo. */
export function ImgSite({ src, alt, srcSet, ...props }: ComponentProps<"img"> & { src: string; alt: string }) {
  const { images } = useContext(Correcao);
  const img = corrigirImagem({ src, alt }, images, DEFAULT_SITE_ORIGIN);
  // eslint-disable-next-line @next/next/no-img-element -- imagens estáticas já no tamanho certo
  return <img {...props} src={img.src} srcSet={img.src === src ? srcSet : undefined} alt={img.alt} />;
}
