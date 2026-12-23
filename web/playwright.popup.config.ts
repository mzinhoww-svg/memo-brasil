import { defineConfig, devices } from "@playwright/test";

/**
 * Popup de oferta no pagamento e no painel de verdade, com o Supabase simulado no navegador (e2e/popup/supabase-falso.ts).
 * Fora da CI: nenhum job de lá compila no modo Supabase. Para rodar:
 *   NEXT_PUBLIC_MM_BACKEND=supabase NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:55999 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=falsa \
 *   NEXT_PUBLIC_VALIDAPAY_CHECKOUT=1 npm run build && npx playwright test --config playwright.popup.config.ts
 */
const port = Number(process.env.E2E_PORT ?? 3211);
const launchOptions = { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH };

export default defineConfig({
  testDir: "./e2e",
  testMatch: /popup-oferta-.*\.spec\.ts/,
  timeout: 45_000,
  reporter: [["list"]],
  outputDir: "test-results/popup",
  use: { baseURL: `http://127.0.0.1:${port}`, serviceWorkers: "block", locale: "pt-BR" },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, launchOptions } },
    { name: "computador", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, launchOptions } },
  ],
  webServer: { command: `npx next start -H 127.0.0.1 -p ${port}`, port, reuseExistingServer: false, timeout: 60_000 },
});
