import type { MetadataRoute } from "next";
import { listarArtigos } from "@/features/blog/dados";
import { siteOrigin } from "@/lib/site";

/** Lido do banco a cada visita: o artigo entra assim que é publicado, e sai assim que é tirado. */
export const dynamic = "force-dynamic";

/** Páginas públicas no domínio canônico (fotosdocasamento.online). Se o banco falhar, as páginas fixas continuam. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteOrigin();
  const artigos = await listarArtigos().catch(() => []);
  const iso = (d: string) => new Date(d).toISOString();
  return [
    { url: origin, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/precos`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${origin}/ajuda`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${origin}/privacidade`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${origin}/termos`, changeFrequency: "yearly", priority: 0.2 },
    ...(artigos.length ? [{ url: `${origin}/blog`, lastModified: artigos.map((a) => iso(a.updated_at)).sort().at(-1), changeFrequency: "daily" as const, priority: 0.7 }] : []),
    ...artigos.map((a) => ({ url: `${origin}/blog/${a.slug}`, lastModified: iso(a.updated_at), changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
