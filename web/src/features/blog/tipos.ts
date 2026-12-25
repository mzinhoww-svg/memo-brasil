/** Correções de auditoria do blog e das páginas do site, e comparação de endereços. Sem banco nem Next: vale no navegador e nos testes. */

/** Vale para o <img> com este `src` (ou para a foto principal, com `hero`). */
export interface RegraImagem { src: string; new_src?: string; alt?: string; hero?: boolean }

/** Só os campos presentes valem. `json_ld: null` tira os dados estruturados da página. */
export interface Correcoes {
  title?: string;
  h1?: string;
  meta_description?: string;
  content?: string;
  images?: RegraImagem[];
  json_ld?: object | null;
}

/** Linha de `blog_artigos` (supabase/migrations/20261225000100_blog_sorank.sql). */
export interface Artigo {
  sorank_article_id: string;
  slug: string;
  title: string;
  meta_description: string;
  content_html: string;
  featured_image_url: string | null;
  featured_image_alt: string | null;
  language: string;
  business_name: string;
  revision: number;
  correcoes: Correcoes;
  versao: number;
  published_at: string;
  updated_at: string;
}
export type ArtigoResumo = Omit<Artigo, "content_html">;

/** Páginas fixas do site que aceitam correção. O corpo delas é produto (câmera de teste, preços) ou texto legal versionado: `content` não entra. */
export const PAGINAS = ["/", "/blog", "/precos", "/ajuda", "/termos", "/privacidade"] as const;
export type Pagina = (typeof PAGINAS)[number];

const semWww = (h: string) => h.toLowerCase().replace(/^www\./, "");
const noSite = (u: URL, site: string) => /^https?:$/.test(u.protocol) && semWww(u.host) === semWww(new URL(site).host);

/** Caminho de uma URL deste site, sem www, barra final nem consulta; `null` se for de outro domínio. */
export function caminhoDaUrl(url: string, site: string): string | null {
  try {
    const u = new URL(url, site);
    return noSite(u, site) ? u.pathname.replace(/\/+$/, "") || "/" : null;
  } catch { return null; }
}

/** Para comparar `/foto.png` com `https://site/foto.png` (com ou sem www). */
export function enderecoDaImagem(src: string, site: string): string {
  try {
    const u = new URL(src.trim(), site);
    return noSite(u, site) ? `${u.pathname}${u.search}` : u.href;
  } catch { return src.trim(); }
}

/** Aplica as regras, em ordem, a uma imagem. */
export function corrigirImagem<T extends { src: string; alt: string }>(img: T, regras: readonly RegraImagem[] | undefined, site: string, hero = false): T {
  let atual = img;
  for (const r of regras ?? []) {
    const vale = (hero && r.hero) || (r.src !== "" && enderecoDaImagem(r.src, site) === enderecoDaImagem(atual.src, site));
    if (vale) atual = { ...atual, src: r.new_src ?? atual.src, alt: r.alt ?? atual.alt };
  }
  return atual;
}

const mesmaImagem = (a: RegraImagem, b: RegraImagem) => (a.hero && b.hero) || (a.src !== "" && a.src === b.src);

/** Soma uma correção às que já valem. Regra da mesma imagem é atualizada no lugar. */
export function somarCorrecoes(antes: Correcoes, novas: Correcoes): Correcoes {
  const { images, ...resto } = novas;
  const soma: Correcoes = { ...antes, ...resto };
  if (images?.length) {
    const lista = [...(antes.images ?? [])];
    for (const r of images) {
      const i = lista.findIndex((x) => mesmaImagem(x, r));
      if (i < 0) lista.push(r);
      else lista[i] = { ...lista[i], ...r, ...(lista[i].hero ? { hero: true } : {}) };
    }
    soma.images = lista;
  }
  return soma;
}
