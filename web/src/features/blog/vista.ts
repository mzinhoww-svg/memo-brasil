import { cache } from "react";
import { siteOrigin } from "@/lib/site";
import { lerArtigo } from "./dados";
import { limparHtml, marcaDoCorpo, textoDe } from "./html";
import { corrigirImagem, type Artigo } from "./tipos";

/** O artigo como a página mostra: os valores recebidos com as correções de auditoria por cima. Página e metadados usam a mesma leitura. */
const ROTULOS: Readonly<Record<string, { publicado: string; atualizado: string }>> = {
  pt: { publicado: "Publicado em", atualizado: "Atualizado em" },
  en: { publicado: "Published on", atualizado: "Updated on" },
  es: { publicado: "Publicado el", atualizado: "Actualizado el" },
};

const DESCRICAO_MAX = 155;
const encurtar = (t: string) => (t.length <= DESCRICAO_MAX ? t : `${t.slice(0, DESCRICAO_MAX).replace(/\s+\S*$/, "")}…`);

/** As datas dos dados estruturados são sempre as da página, também num bloco enviado pela auditoria. */
function comDatas(ld: object, publicado: string, atualizado: string): object {
  const no = (v: unknown): unknown => {
    if (typeof v !== "object" || v === null || Array.isArray(v)) return v;
    const o = v as Record<string, unknown>;
    const artigo = [o["@type"]].flat().some((t) => typeof t === "string" && /(Article|Posting)$/.test(t));
    return { ...o, ...(artigo ? { datePublished: publicado, dateModified: atualizado } : {}), ...(Array.isArray(o["@graph"]) ? { "@graph": o["@graph"].map(no) } : {}) };
  };
  return Array.isArray(ld) ? ld.map(no) : (no(ld) as object);
}

/** O banco devolve `+00:00` com microssegundos; a página usa sempre o mesmo formato ISO. */
const iso = (d: string) => new Date(d).toISOString();
export const urlDoArtigo = (slug: string) => `${siteOrigin()}/blog/${slug}`;
export const diaPorExtenso = (d: string, idioma = "pt-BR") => new Intl.DateTimeFormat(idioma, { dateStyle: "long", timeZone: "America/Sao_Paulo" }).format(new Date(d));

export function verArtigo(a: Artigo) {
  const c = a.correcoes, site = siteOrigin(), url = urlDoArtigo(a.slug);
  const html = limparHtml(c.content ?? a.content_html, { regras: c.images, site });
  const base = { src: a.featured_image_url ?? "", alt: a.featured_image_alt ?? a.title };
  const foto = corrigirImagem(base, c.images, site, true);
  const descricao = c.meta_description ?? (a.meta_description || encurtar(textoDe(html)));
  const publicado = iso(a.published_at), modificado = iso(a.updated_at);
  const organizacao = { "@type": "Organization", name: a.business_name };
  const padrao = {
    "@context": "https://schema.org", "@type": "BlogPosting", headline: a.title, description: descricao,
    ...(foto.src ? { image: [new URL(foto.src, site).href] } : {}),
    datePublished: publicado, dateModified: modificado, inLanguage: a.language,
    mainEntityOfPage: { "@type": "WebPage", "@id": url }, author: organizacao, publisher: organizacao,
  };
  return {
    url, html, foto: foto.src ? foto : null, descricao, marca: marcaDoCorpo(html),
    titleTag: c.title ?? a.title, h1: c.h1 ?? a.title, idioma: a.language,
    rotulos: ROTULOS[a.language.slice(0, 2).toLowerCase()] ?? ROTULOS.en,
    publicado, modificado,
    /** `null` = a auditoria pediu para tirar. */
    jsonLd: c.json_ld === undefined ? padrao : c.json_ld && comDatas(c.json_ld, publicado, modificado),
  };
}

/** Uma leitura por pedido: metadados e página usam a mesma. */
export const lerVista = cache(async (slug: string) => {
  const a = await lerArtigo(slug);
  return a && verArtigo(a);
});
