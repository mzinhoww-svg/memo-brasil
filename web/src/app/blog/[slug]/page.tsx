import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CascaBlog } from "@/features/blog/CascaBlog";
import { JsonLd } from "@/features/blog/pagina";
import { diaPorExtenso, lerVista } from "@/features/blog/vista";
import { WIDE_IMAGE } from "@/features/share/previews";

/** Lida do banco a cada visita: publicação, edição e correção aparecem na hora. */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = await lerVista((await params).slug);
  if (!v) return { title: "Artigo não encontrado", robots: { index: false } };
  const images = v.foto ? [{ url: v.foto.src, alt: v.foto.alt }] : [WIDE_IMAGE];
  return {
    title: { absolute: v.titleTag },
    description: v.descricao,
    alternates: { canonical: v.url },
    openGraph: { type: "article", locale: v.idioma.replace("-", "_"), siteName: "Revela", title: v.titleTag, description: v.descricao, url: v.url, images, publishedTime: v.publicado, modifiedTime: v.modificado },
    twitter: { card: "summary_large_image", title: v.titleTag, description: v.descricao, images: images.map((i) => i.url) },
  };
}

export default async function PaginaDoArtigo({ params }: Props) {
  const v = await lerVista((await params).slug);
  if (!v) notFound();
  return (
    <CascaBlog>
      <main>
        <article className="blog-artigo" lang={v.idioma}>
          <h1>{v.h1}</h1>
          <p className="blog-datas">
            <span>{v.rotulos.publicado} <time dateTime={v.publicado}>{diaPorExtenso(v.publicado, v.idioma)}</time></span>
            {v.modificado > v.publicado && <span>{v.rotulos.atualizado} <time dateTime={v.modificado}>{diaPorExtenso(v.modificado, v.idioma)}</time></span>}
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem do artigo, em servidor de terceiro */}
          {v.foto && <img className="blog-capa" src={v.foto.src} alt={v.foto.alt} fetchPriority="high" />}
          {/* o HTML já saiu limpo de limparHtml */}
          <div className="blog-corpo" data-corpo={v.marca} dangerouslySetInnerHTML={{ __html: v.html }} />
        </article>
      </main>
      {v.jsonLd && <JsonLd dados={v.jsonLd} />}
    </CascaBlog>
  );
}
