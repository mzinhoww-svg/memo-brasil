import type { TipoSuperficie } from "@/components/revela/Superficie";

const SITE = ["Main", "Apoio-precos", "Apoio-termos", "Apoio-ajuda", "Feed-email-sair"];
const SISTEMA = ["Abertura-splash", "Apoio-offline"];

/** Superfície da rota real em que cada tela de `/dev/revela` aparece; `null` = sistema e Master, que não têm uma. */
export function superficieDaTela(html: string): TipoSuperficie | null {
  if (html.startsWith("Master-") || SISTEMA.includes(html)) return null;
  if (SITE.includes(html)) return "site";
  if (html.startsWith("Convidado-codigo")) return "anfitriao"; // só /entrar usa
  return /^(Convidado|Feed)-/.test(html) ? "convidado" : "anfitriao";
}
