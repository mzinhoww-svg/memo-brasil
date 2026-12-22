import { FAQ } from "@/features/marketing/faq";
import { loadPublicTiers } from "@/features/marketing/pricing";
import { siteOrigin } from "@/lib/site";

export const revalidate = 3600;

/** Resumo do site em texto para assistentes de IA (llmstxt.org). Preços e dúvidas saem das mesmas fontes da home. */
export async function GET() {
  const o = siteOrigin();
  const tiers = await loadPublicTiers();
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
    `- [Termos de uso](${o}/termos)`,
    `- [Política de privacidade](${o}/privacidade)`,
    "",
  ].join("\n");
  return new Response(texto, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
