import type { Viewport } from "next";
import type { TipoSuperficie } from "@/components/revela/Superficie";

/* Cor da barra do sistema: precisa ser literal e espelha o --bg de cada tema (tokens.css); superficie.test.ts confere. */
const ESCURO = "#0B0C0F";
const CLARO = "#ECEEF1";

export const BARRA_ESCURA = { themeColor: ESCURO, colorScheme: "dark" } satisfies Viewport;

/** `viewport` de cada superfície, para o `layout.tsx` do segmento. */
export const BARRA: Record<TipoSuperficie, Viewport> = {
  site: { themeColor: CLARO, colorScheme: "light" },
  anfitriao: { themeColor: [{ media: "(prefers-color-scheme: light)", color: CLARO }, { media: "(prefers-color-scheme: dark)", color: ESCURO }], colorScheme: "light dark" },
  convidado: BARRA_ESCURA,
};
