import type { Metadata } from "next";

/** Prévia das páginas públicas (1200 × 630). Quem define `openGraph` numa página repete a imagem: o Next troca o objeto inteiro. Gerada por scripts/gen-previas.mjs. */
export const WIDE_IMAGE = { url: "/og/revela-turma.jpg", width: 1200, height: 630, alt: "Revela: todo mundo fotografa, ninguém espia. Cinco câmeras de pelúcia lado a lado" };

/**
 * Metadados de uma página pública do site: título e descrição próprios, endereço canônico e a prévia com o mesmo texto.
 * Sem isto a página herda a descrição e o `og:url` da home, e o Google lê as duas como a mesma.
 */
export function publicPage(path: string, title: string, description: string): Metadata {
  return {
    title: { absolute: `${title} | Revela` },
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "pt_BR", siteName: "Revela", title, description, url: path, images: [WIDE_IMAGE] },
  };
}

/**
 * Prévias de link (WhatsApp, iMessage, Instagram) das páginas que vão nas mensagens ao anfitrião.
 * O WhatsApp mostra a imagem num quadrado pequeno: a imagem dessas páginas já é quadrada (símbolo, nome e duas câmeras, sem nada cortado).
 * A prévia não mostra preço, para não ficar velha quando o preço muda.
 */
export const SQUARE_IMAGE = { url: "/og/revela-turma-quadrada.jpg", width: 600, height: 600, alt: "Revela: duas câmeras de pelúcia, uma revelada e uma com cadeado" };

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
