import type { Metadata } from "next";

/**
 * Prévias de link (WhatsApp, iMessage, Instagram) das páginas que vão nas mensagens ao anfitrião.
 * O WhatsApp mostra a imagem num quadrado pequeno: a imagem dessas páginas já é quadrada (a câmera inteira, sem texto cortado).
 * A prévia não mostra preço, para não ficar velha quando o preço muda.
 */
export const SQUARE_IMAGE = { url: "/og/revela-quadrado.jpg", width: 600, height: 600, alt: "Câmera do Revela" };

export type LinkVariant = "qr" | "plano" | "pagamento" | "entrar";

const TEXTS: Record<LinkVariant, { title: string; description: string }> = {
  qr: { title: "O QR do seu evento está pronto", description: "Imprima e coloque nas mesas. Os convidados fotografam pelo celular, sem baixar nada." },
  plano: { title: "Libere mais convidados", description: "Mais convidados e 36 poses por pessoa. Toque para ver o preço com o seu desconto." },
  pagamento: { title: "Sua câmera continua pronta", description: "Termine o pagamento em um toque e libere o evento para todos os convidados." },
  entrar: { title: "Entrar no Revela", description: "Abra o seu evento direto, sem senha. O link vale uma vez, por 24 horas." },
};

export const linkVariant = (v: unknown): LinkVariant =>
  v === "qr" || v === "plano" || v === "pagamento" ? v : "entrar";

/** Metadados de uma página de app (fora do Google) com a prévia quadrada. */
export function appPreview(title: string, description: string): Metadata {
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { type: "website", locale: "pt_BR", siteName: "Revela", title, description, images: [SQUARE_IMAGE] },
    twitter: { card: "summary", title, description, images: [SQUARE_IMAGE.url] },
  };
}

export const linkPreview = (v: unknown): Metadata => {
  const t = TEXTS[linkVariant(v)];
  return appPreview(t.title, t.description);
};
