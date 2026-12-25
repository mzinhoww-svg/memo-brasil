import type { Metadata } from "next";
import Link from "next/link";
import { CascaBlog } from "@/features/blog/CascaBlog";
import { H1Site } from "@/features/blog/correcao";
import { listarArtigos } from "@/features/blog/dados";
import { metadadosCorrigidos, PaginaCorrigida } from "@/features/blog/pagina";
import { corrigirImagem } from "@/features/blog/tipos";
import { diaPorExtenso } from "@/features/blog/vista";
import { publicPage } from "@/features/share/previews";
import { siteOrigin } from "@/lib/site";

/** Lida do banco a cada visita: o artigo aparece assim que é publicado. */
export const dynamic = "force-dynamic";

export const generateMetadata = (): Promise<Metadata> =>
  metadadosCorrigidos("/blog", publicPage("/blog", "Blog: ideias para as fotos da festa", "Ideias e passo a passo para reunir as fotos dos convidados no casamento, nos 15 anos e em qualquer festa."));

export default async function Blog() {
  const artigos = await listarArtigos();
  return (
    <PaginaCorrigida caminho="/blog">
      <CascaBlog>
        <main className="blog-lista">
          <H1Site className="site-titulo">Blog</H1Site>
          <p className="site-frase">Ideias para reunir as fotos que os convidados tiram.</p>
          {artigos.length === 0 && <p>Os primeiros textos chegam em breve.</p>}
          <ul>
            {artigos.map((a) => {
              const foto = corrigirImagem({ src: a.featured_image_url ?? "", alt: "" }, a.correcoes.images, siteOrigin(), true);
              return (
                <li key={a.slug}>
                  <Link href={`/blog/${a.slug}`} prefetch={false}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- imagem do artigo, em servidor de terceiro */}
                    {foto.src && <img src={foto.src} alt="" loading="lazy" decoding="async" />}
                    <span>
                      <h2>{a.correcoes.h1 ?? a.title}</h2>
                      <p>{a.correcoes.meta_description ?? a.meta_description}</p>
                      <time dateTime={new Date(a.published_at).toISOString()}>{diaPorExtenso(a.published_at)}</time>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </main>
      </CascaBlog>
    </PaginaCorrigida>
  );
}
