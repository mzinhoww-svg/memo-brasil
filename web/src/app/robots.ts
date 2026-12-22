import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site";

/**
 * Aqui só fica o que o robô não deve nem abrir (API, retorno de login, link de uso único, telas de desenvolvimento).
 * As telas do app saem do Google pelo cabeçalho `X-Robots-Tag: noindex` (next.config.ts). Elas não podem ser bloqueadas aqui:
 * bloqueado, o robô não lê o noindex, e um convite publicado numa rede social pode aparecer na busca.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api", "/auth", "/dev", "/entrar/link"] },
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
