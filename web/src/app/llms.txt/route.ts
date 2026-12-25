import { FAQ } from "@/features/marketing/faq";
import { loadPublicTiers } from "@/features/marketing/pricing";
import { listarArtigos } from "@/features/blog/dados";
import { siteOrigin } from "@/lib/site";

/** Lido a cada visita: o artigo novo entra na lista na hora. Os preços vêm do cache de 1 hora. */
export const dynamic = "force-dynamic";

/** Resumo do site em texto para assistentes de IA (llmstxt.org). Preços e dúvidas saem das mesmas fontes da home. */
export async function GET() {
  const o = siteOrigin();
  const [tiers, artigos] = await Promise.all([loadPublicTiers(), listarArtigos().catch(() => [])]);
  const texto = [
    "# Revela",
    "",
    "> Câmera descartável digital para casamentos e festas no Brasil. Os convidados escaneiam um QR Code, fotografam pelo navegador do celular, sem baixar app, e todas as fotos se revelam juntas na hora que o anfitrião marcou.",
    "",
    "## Preços (pagamento único por evento, sem assinatura)",
    "",
    ...tiers.map((t) => `- ${t.label}: ${t.price}`),
    "",
    "## Dúvidas frequentes",
    "",
    ...FAQ.map((f) => `- ${f.q} ${f.a}`),
    "",
    "## Páginas",
    "",
    `- [Início](${o}/): como funciona, preços e dúvidas`,
    `- [Preços](${o}/precos): faixas por número de convidados`,
    `- [Ajuda](${o}/ajuda): respostas para quem organiza e para quem fotografa`,
    `- [Blog](${o}/blog): ideias para as fotos da festa`,
    `- [Termos de uso](${o}/termos)`,
    `- [Política de privacidade](${o}/privacidade)`,
    "",
    ...(artigos.length ? ["## Artigos do blog", "", ...artigos.map((a) => `- [${a.title}](${o}/blog/${a.slug}): ${a.meta_description}`), ""] : []),
  ].join("\n");
  return new Response(texto, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
