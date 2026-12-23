import { test as base, type Page } from "@playwright/test";
import type { Tela, Tema } from "./telas";

/** Uma página por processo, reaproveitada entre as telas: abrir contexto novo custa mais que a medição. */
export const test = base.extend<object, { tela: Page }>({
  tela: [async ({ browser }, use) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", serviceWorkers: "block" });
    const page = await ctx.newPage();
    await use(page);
    await ctx.close();
  }, { scope: "worker" }],
});

/**
 * A moldura de `/dev/revela` corta na altura do aparelho o que no app rola. Estas telas recebem aqui a regra da rota real; as outras são medidas como vêm.
 * O risco da base do aparelho (`.home-ind`) e o seletor de etapa do painel (`.dz-demo`) só existem em `/dev`: somem em todas.
 */
const NO_PAINEL = [
  "Pagamento-resumo", "Pagamento-pix", "Pagamento-cartao", "Pagamento-3ds", "Pagamento-processando", "Pagamento-aprovado", "Pagamento-falhou", "Pagamento-trocar-plano",
  "Anfitriao-ajustes", "Anfitriao-convidados", "Anfitriao-moderar",
  "Painel-resumo", "Painel-convites", "Painel-programacao", "Painel-aviso", "Painel-downloads", "Painel-moderacao", "Painel-excluir", "Painel-convite-a5",
  "QR-convite", "QR-compartilhar",
];
/** `RevealedFeed` usa `scroll`; a tela de referência, não. */
const ROLA_POR_DENTRO = ["Feed-evento"];

async function soltarMoldura(page: Page, id: string): Promise<void> {
  await page.addStyleTag({ content: `.dev-frame .scr .home-ind { display: none; } .dz-demo { visibility: hidden; }${ROLA_POR_DENTRO.includes(id) ? " .dev-frame .safe { overflow: hidden auto !important; padding-bottom: calc(var(--tabs-h) + 8px) !important; }" : ""}` });
  if (NO_PAINEL.includes(id)) await page.locator(".dev-frame").evaluate((e) => e.classList.add("painel-scope")); // src/styles/painel-scope.css
}

/** Movimento já terminado: entradas no estado final, laços parados. Chamar de novo depois de mudar o layout. */
export async function assentar(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter((i) => i.loading !== "lazy" && !i.complete).map((i) => new Promise((ok) => { i.onload = i.onerror = ok; })));
    for (const a of document.getAnimations()) { if (a.effect?.getComputedTiming().endTime === Infinity) a.cancel(); else a.finish(); }
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  });
}

export async function abrir(page: Page, tela: Tela, opcoes: { largura?: number; altura?: number; tema?: Tema } = {}): Promise<void> {
  const { largura = 390, altura = 844, tema = tela.temas[0] } = opcoes;
  await page.setViewportSize({ width: largura, height: altura });
  await page.emulateMedia({ colorScheme: tema === "claro" ? "light" : "dark", reducedMotion: "reduce" });
  const r = await page.goto(new URL(tela.rota, test.info().project.use.baseURL).href, { waitUntil: "load" });
  if (r?.status() !== 200) throw new Error(`${tela.rota} respondeu ${r?.status()}`);
  // a folha vem do servidor fechada e transparente: só abre depois que o React assume a página
  await page.waitForFunction(() => !document.querySelector('.rv-backdrop[data-open="false"], .rv-sheet-motion[data-open="false"]'));
  await soltarMoldura(page, tela.id);
  await assentar(page);
}
