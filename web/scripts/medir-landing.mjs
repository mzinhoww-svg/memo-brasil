// Mede a landing num build de produção já servido, em celular simulado (4G lento: 150 ms de ida e volta, 1,6 Mb/s; processador 4x mais lento).
// Uso: npm run build && npx next start -p 3210 &  depois  node scripts/medir-landing.mjs [http://localhost:3210/] [rodadas]
// PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH aponta um Chromium já instalado. A saída traz as medianas e cada rodada.
import { chromium, devices } from "@playwright/test";

const [url = "http://localhost:3210/", rodadas = "5"] = process.argv.slice(2);
const KB = 1024;
const mediana = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });

async function medir() {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], serviceWorkers: "block" });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1e6) / 8, uploadThroughput: (750 * 1e3) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  const pedidos = new Map();
  cdp.on("Network.responseReceived", (e) => pedidos.set(e.requestId, { url: e.response.url, tipo: e.type, bytes: 0 }));
  cdp.on("Network.loadingFinished", (e) => { const p = pedidos.get(e.requestId); if (p) p.bytes = e.encodedDataLength; });

  await page.addInitScript(() => {
    window.__m = { lcp: 0, alvo: "", cls: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__m.lcp = e.startTime; window.__m.alvo = e.element ? `${e.element.tagName.toLowerCase()}.${String(e.element.className).split(" ")[0]}` : ""; } }).observe({ type: "largest-contentful-paint", buffered: true });
    // CLS como o Chrome define: maior janela de sessão (até 1 s entre saltos, até 5 s no total).
    let janela = 0, inicio = 0, ultimo = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.hadRecentInput) continue;
        if (e.startTime - ultimo > 1000 || e.startTime - inicio > 5000) { janela = 0; inicio = e.startTime; }
        janela += e.value; ultimo = e.startTime;
        window.__m.cls = Math.max(window.__m.cls, janela);
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

  await page.goto(url, { waitUntil: "load" });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);

  const html = await (await ctx.request.get(url)).text();
  const noHtml = new Set([...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => new URL(m[1].replaceAll("&amp;", "&"), url).href));
  const antes = await page.evaluate(() => window.__m);
  const soma = (f) => [...pedidos.values()].filter(f).reduce((n, p) => n + p.bytes, 0) / KB;
  const scripts = {
    inicialKB: soma((p) => p.tipo === "Script" && noHtml.has(p.url)),
    semRolarKB: soma((p) => p.tipo === "Script"),
    totalSemRolarKB: soma(() => true),
  };

  // Rola a página inteira: imagem sem medida e seção sob demanda só mexem no layout aqui.
  const altura = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < altura; y += 600) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(150); }
  await page.waitForTimeout(500);
  const clsRolando = await page.evaluate(() => window.__m.cls);
  await ctx.close();
  return { lcpMs: Math.round(antes.lcp), alvoLcp: antes.alvo, cls: +antes.cls.toFixed(4), clsRolando: +clsRolando.toFixed(4), ...Object.fromEntries(Object.entries(scripts).map(([k, v]) => [k, +v.toFixed(1)])) };
}

try {
  await medir(); // aquece o servidor; não conta
  const todas = [];
  for (let i = 0; i < Number(rodadas); i++) todas.push(await medir());
  const chaves = Object.keys(todas[0]).filter((k) => k !== "alvoLcp");
  console.log(JSON.stringify({ url, mediana: Object.fromEntries(chaves.map((k) => [k, mediana(todas.map((t) => t[k]))])), rodadas: todas }, null, 1));
} finally {
  await browser.close();
}
