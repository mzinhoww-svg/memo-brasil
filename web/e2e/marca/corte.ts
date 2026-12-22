import type { Page } from "@playwright/test";

/** O que rola de lado de propósito. Qualquer outra rolagem horizontal é defeito. */
const CARROSSEIS = ".stories, .cx-track";

/** Rolagem horizontal da página, com quem passa da borda, e de qualquer área fora da lista de carrosséis. */
export function rolagemHorizontal(page: Page): Promise<string[]> {
  return page.evaluate((carrosseis) => {
    const nome = (e: Element) => `${e.tagName.toLowerCase()}${e.classList[0] ? `.${e.classList[0]}` : ""}`;
    const raiz = document.documentElement;
    const todos = [...document.querySelectorAll("body *")];
    const achados: string[] = [];
    const sobra = raiz.scrollWidth - raiz.clientWidth;
    if (sobra > 1) achados.push(`rolagem horizontal de ${sobra}px (${todos.filter((e) => e.getBoundingClientRect().right > raiz.clientWidth + 1).slice(0, 3).map(nome).join(", ")})`);
    // `overflow-y: auto` sozinho já faz o navegador rolar também de lado.
    for (const e of todos) {
      const passa = e.scrollWidth - e.clientWidth;
      if (passa > 1 && !e.matches(carrosseis) && /auto|scroll/.test(getComputedStyle(e).overflowX)) achados.push(`${nome(e)} rola ${passa}px de lado`);
    }
    return achados;
  }, CARROSSEIS);
}

/**
 * Texto que passa de um ancestral com `overflow` escondido, ou dos lados da janela, e não pode ser alcançado rolando.
 * `.scr` esconde a sobra, então só olhar a rolagem da página deixaria corte passar. Reticências são corte de propósito, mas só no eixo delas.
 */
export function textosCortados(page: Page): Promise<string[]> {
  return page.evaluate((carrosseis) => {
    const FOLGA = 2;
    type Caixa = { left: number; right: number; top: number; bottom: number };
    const achados = new Set<string>();
    const nos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = nos.nextNode() as Text | null; n; n = nos.nextNode() as Text | null) {
      const el = n.parentElement;
      const texto = n.data.replace(/\s+/g, " ").trim();
      if (!texto || !el || el.closest('script, style, noscript, .rv-skip, [aria-hidden="true"], [inert]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const faixa = document.createRange();
      faixa.selectNodeContents(n);
      let rects: Caixa[] = [...faixa.getClientRects()].filter((r) => r.width >= 2 && r.height >= 4);
      let olharX = true, olharY = true, soParaLeitor = false;
      const acusar = (por: string) => achados.add(`texto cortado: "${texto.slice(0, 40)}" por ${por}`);
      const passaX = (c: Caixa) => rects.some((r) => r.left < c.left - FOLGA || r.right > c.right + FOLGA);
      // 20% da altura: a caixa da letra é mais alta que a letra.
      const passaY = (c: Caixa) => rects.some((r) => { const h = (r.bottom - r.top) * 0.2; return r.top + h < c.top - FOLGA || r.bottom - h > c.bottom + FOLGA; });
      let cortado = false;
      for (let p: Element | null = el; p && p !== document.body && (olharX || olharY); p = p.parentElement) {
        const s = getComputedStyle(p), c = p.getBoundingClientRect();
        if (s.display === "contents" || s.display === "inline") continue;
        const escondeX = /hidden|clip/.test(s.overflowX), escondeY = /hidden|clip/.test(s.overflowY);
        if (s.clip === "rect(0px, 0px, 0px, 0px)" || ((escondeX || escondeY) && c.width <= 2 && c.height <= 2)) { soParaLeitor = true; break; }
        // Daqui para cima só importa a parte que as reticências deixaram à vista.
        if (escondeX && s.textOverflow === "ellipsis") rects = rects.map((r) => ({ top: r.top, bottom: r.bottom, left: Math.max(r.left, c.left), right: Math.min(r.right, c.right) })).filter((r) => r.right > r.left);
        if (escondeY && Number(s.webkitLineClamp) > 0) rects = rects.filter((r) => (r.top + r.bottom) / 2 < c.bottom);
        if ((olharX && escondeX && passaX(c)) || (olharY && escondeY && passaY(c))) { acusar(`${p.tagName.toLowerCase()}${p.classList[0] ? `.${p.classList[0]}` : ""}`); cortado = true; break; }
        if (/auto|scroll/.test(s.overflowX) && p.matches(carrosseis)) olharX = false;
        if (/auto|scroll/.test(s.overflowY)) olharY = false;
      }
      // Os lados da janela valem mesmo com `overflow-x: clip` em html ou body, que some com a rolagem da página.
      if (!cortado && !soParaLeitor && olharX && passaX({ left: 0, right: document.documentElement.clientWidth, top: 0, bottom: 0 })) acusar("borda da janela");
    }
    return [...achados];
  }, CARROSSEIS);
}

/** Controles que não recebem o toque no centro ou perto de uma das bordas, mesmo depois de rolar até eles. */
export function controlesCobertos(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const achados: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea, [role=button], [role=tab], [role=radio], [role=switch]")) {
      if (e.closest('.rv-skip, [aria-hidden="true"], [inert], :disabled') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const antes = scrollY;
      e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      // `scrollIntoView` também rola área com `overflow: hidden`, que a pessoa não consegue rolar.
      for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.overflowY === "hidden") p.scrollTop = 0;
        if (s.overflowX === "hidden") p.scrollLeft = 0;
      }
      // Barra que só entra depois de rolar, como o botão fixo da landing, precisa de tempo para aparecer.
      if (scrollY !== antes) for (let q = 0; q < 3; q++) await new Promise((ok) => requestAnimationFrame(ok));
      if (getComputedStyle(e).pointerEvents === "none") continue;
      // Link que quebra em duas linhas: cada pedaço é um alvo.
      const alvos = [...e.getClientRects()].filter((r) => r.width >= 4 && r.height >= 4);
      const livre = (x: number, y: number) => { const t = document.elementFromPoint(x, y); return t && (e.contains(t) || t.closest("label")?.control === e) ? null : { por: t }; };
      const coberto = alvos.flatMap((r) => {
        const dx = Math.min(6, r.width * 0.2), dy = Math.min(6, r.height * 0.2), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
        return [[cx, cy], [r.left + dx, cy], [r.right - dx, cy], [cx, r.top + dy], [cx, r.bottom - dy]]
          .filter(([, y]) => r.height <= innerHeight || (y >= 0 && y < innerHeight)).map(([x, y]) => livre(x, y));
      }).find((c) => c);
      if (!coberto) continue;
      const nome = (e.getAttribute("aria-label") ?? e.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
      achados.push(`"${nome || e.tagName.toLowerCase()}" ${coberto.por ? `coberto por ${coberto.por.tagName.toLowerCase()}${coberto.por.classList[0] ? `.${coberto.por.classList[0]}` : ""}` : "fora da tela"}`);
    }
    for (const e of [document.scrollingElement!, ...document.querySelectorAll("body *")]) if (e.scrollTop || e.scrollLeft) e.scrollTo({ top: 0, left: 0, behavior: "instant" });
    return achados;
  });
}

/**
 * Alvos menores que 44 x 44 px, pela área que recebe o toque de verdade: anda do centro para os quatro lados enquanto o ponto ainda é do controle
 * (ou do rótulo dele). Assim a área ampliada por ::before conta, e a parte coberta pelo vizinho não. Link no meio de uma frase é isento (WCAG 2.5.8).
 */
export function alvosPequenos(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const MINIMO = 44, FOLGA = 0.5;
    const achados = new Set<string>();
    for (const e of document.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea, summary, [role=button], [role=tab], [role=radio], [role=checkbox], [role=switch], .seg > *, .chip")) {
      if (e.closest('.rv-skip, .rv-sr-only, [aria-hidden="true"], [inert], :disabled') || !e.checkVisibility({ opacityProperty: false, visibilityProperty: true })) continue;
      const pai = e.parentElement!;
      const naFrase = e.matches("a, button") && getComputedStyle(e).display === "inline" && [...pai.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && /[a-zà-ú]{2}/i.test(n.textContent ?? ""));
      if (naFrase || getComputedStyle(e).pointerEvents === "none") continue;
      e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      const r = e.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
      const rotulos = [...((e as HTMLInputElement).labels ?? [])];
      const meu = (x: number, y: number) => { const t = document.elementFromPoint(x, y); return !!t && (e.contains(t) || rotulos.some((l) => l.contains(t))); };
      if (!meu(cx, cy)) continue; // coberto: quem acusa é controlesCobertos
      const andar = (dx: number, dy: number) => { let n = 0; while (n < MINIMO && meu(cx + dx * (n + FOLGA), cy + dy * (n + FOLGA))) n += FOLGA; return n; };
      const largura = andar(-1, 0) + andar(1, 0), altura = andar(0, -1) + andar(0, 1);
      if (largura >= MINIMO - 2 * FOLGA && altura >= MINIMO - 2 * FOLGA) continue;
      const nome = (e.getAttribute("aria-label") ?? e.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
      achados.add(`alvo pequeno: "${nome || e.tagName.toLowerCase()}" (${e.tagName.toLowerCase()}${e.classList[0] ? `.${e.classList[0]}` : ""}) ${Math.round(largura)}x${Math.round(altura)}`);
    }
    for (const e of [document.scrollingElement!, ...document.querySelectorAll("body *")]) if (e.scrollTop || e.scrollLeft) e.scrollTo({ top: 0, left: 0, behavior: "instant" });
    return [...achados];
  });
}

/** Obturador da câmera do convidado que deixou de ser redondo ou encosta no contador ou na roda. */
export function obturadorApertado(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const FOLGA = 8;
    return [...document.querySelectorAll(".body-row")].flatMap((linha) => {
      const caixa = (s: string) => linha.querySelector(s)!.getBoundingClientRect();
      const o = caixa(".shutter"), contador = caixa(".rv-counter"), roda = caixa(".wheel");
      const achados: string[] = [];
      if (Math.abs(o.width - o.height) > 0.5) achados.push(`obturador oval: ${o.width.toFixed(1)}x${o.height.toFixed(1)}`);
      if (o.left - contador.right < FOLGA) achados.push(`obturador a ${(o.left - contador.right).toFixed(1)}px do contador`);
      if (roda.left - o.right < FOLGA) achados.push(`obturador a ${(roda.left - o.right).toFixed(1)}px da roda`);
      return achados;
    });
  });
}
