import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CorrecaoProvider } from "./correcao";
import { lerCorrecoesDaPagina } from "./dados";
import type { Pagina } from "./tipos";

export function JsonLd({ dados }: { dados: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }} />;
}

/** Metadados de uma página fixa com o título e a descrição corrigidos pela auditoria, também na prévia do link. */
export async function metadadosCorrigidos(caminho: Pagina, padrao: Metadata): Promise<Metadata> {
  const c = await lerCorrecoesDaPagina(caminho);
  if (c.title === undefined && c.meta_description === undefined) return padrao;
  const title = c.title, description = c.meta_description;
  return {
    ...padrao,
    ...(title === undefined ? {} : { title: { absolute: title } }),
    ...(description === undefined ? {} : { description }),
    openGraph: { ...padrao.openGraph, ...(title === undefined ? {} : { title }), ...(description === undefined ? {} : { description }) },
  };
}

/** Página fixa do site com as correções da auditoria. `jsonLd` é o bloco do código, que a correção troca ou tira. */
export async function PaginaCorrigida({ caminho, jsonLd, children }: { caminho: Pagina; jsonLd?: object; children: ReactNode }) {
  const c = await lerCorrecoesDaPagina(caminho);
  const dados = c.json_ld === undefined ? jsonLd : c.json_ld;
  return (
    <CorrecaoProvider h1={c.h1} images={c.images}>
      {children}
      {dados && <JsonLd dados={dados} />}
    </CorrecaoProvider>
  );
}
