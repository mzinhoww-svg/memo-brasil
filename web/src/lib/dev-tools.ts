/** Ferramentas de homologação (festa de exemplo, guia de componentes, troca de identidade). Só existem em build com NEXT_PUBLIC_MM_DEV_TOOLS=1 (E2E/desenvolvimento); o build público não as inclui. */
export const devToolsEnabled = (): boolean => process.env.NEXT_PUBLIC_MM_DEV_TOOLS === "1";

/** Amostras de direção em telas reais (ex.: `/painel/<id>?direcao=nova`): só com as ferramentas de dev ligadas e nunca no deploy de produção da Vercel. */
export const direcaoExperimentalLiberada = (): boolean =>
  devToolsEnabled() && process.env.NEXT_PUBLIC_MM_VERCEL_ENV !== "production" && process.env.VERCEL_ENV !== "production";
