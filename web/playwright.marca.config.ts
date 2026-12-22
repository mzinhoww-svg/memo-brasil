import { defineConfig, devices } from "@playwright/test";

/**
 * Nova marca: contraste em pixel, layout e capturas das telas de /dev/revela (specs/projects/nova-marca/architecture.md, seção 7).
 * Build antes com as mesmas variáveis do job `layout-e2e` da CI. PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH aponta um Chromium já instalado; sem ela vale o do Playwright.
 */
const port = Number(process.env.E2E_PORT ?? 3207);
const baseURL = process.env.E2E_BASE_URL ?? `http://127.0.0.1:${port}`;
if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(baseURL).hostname)) throw new Error("Os testes da marca só rodam contra um app local.");

export default defineConfig({
  testDir: "./e2e",
  testMatch: /marca-.*\.spec\.ts/,
  timeout: 60_000,
  fullyParallel: true,
  workers: process.env.MARCA_WORKERS ? Number(process.env.MARCA_WORKERS) : "100%",
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  outputDir: "test-results/marca",
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    serviceWorkers: "block",
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  webServer: process.env.E2E_BASE_URL ? undefined : { command: `npx next start -H 127.0.0.1 -p ${port}`, url: baseURL, reuseExistingServer: !process.env.CI, timeout: 60_000 },
});
