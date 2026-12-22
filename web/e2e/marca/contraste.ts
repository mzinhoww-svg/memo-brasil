import type { Page } from "@playwright/test";
import { PNG } from "pngjs";
import { assentar } from "./pagina";

/**
 * Contraste medido no que a tela mostra (architecture.md, seção 7). O axe não decide sobre foto, degradê e grão.
 *
 * Três fotos por posição: sem texto, com cada trecho pintado inteiro numa cor de sonda e com cada trecho pintado inteiro na própria cor.
 * A sonda diz onde o texto aparece. A última já traz `opacity`, `filter`, véu e mistura de cor aplicados pelo navegador, então a razão sai de
 * pixel contra pixel, sem adivinhar o alfa de camada nenhuma.
 *
 * Não alcança: texto em `content` de ::before/::after, em canvas e em imagem.
 * O que não deu para medir sai em `semMedida`; só os motivos da lista em `classificar` são aceitos.
 */
export interface Medida { texto: string; alvo: string; razao: number; minimo: number; cor: string; fundo: string }
export interface SemMedida { texto: string; alvo: string; motivo: string; aceito: boolean }
type Rgb = [number, number, number];
interface Trecho { chave: number; texto: string; alvo: string; cor: string; grande: boolean; cx: number; cy: number; w: number; h: number; angulo: number }

/** Carimbo impresso na foto: faz parte da foto do usuário e não muda (functional_spec.md, seção 4). */
const NA_FOTO = ".rv-print .rv-stamp, .rvl-print .rv-tag, .rv-printback__stamp";
const FOLHA = ".sheet-full, .rv-backdrop, [role=dialog], [role=alertdialog]";
/** Parte dos pixels do fundo, os mais próximos da cor do texto, que pode ficar abaixo da razão informada. */
const PERCENTIL = 0.05;
/** Quanto da sonda precisa chegar à foto. Abaixo disso o texto conta como coberto, por exemplo atrás da barra de abas quase opaca. */
const VISIVEL = 0.2;
const MAX_POSICOES = 120;
/** Quanto a janela cresce para alcançar o texto que `.scr` (100dvh, sem rolagem) corta. */
const JANELA_ALTA = 3;

const linear = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const luminancia = (f: PNG, i: number) => 0.2126 * linear[f.data[i]] + 0.7152 * linear[f.data[i + 1]] + 0.0722 * linear[f.data[i + 2]];
const razaoDe = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const pixel = (f: PNG, i: number): Rgb => [f.data[i], f.data[i + 1], f.data[i + 2]];
const hex = (c: Rgb) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

/** Posição, nos dados da foto, de cada pixel atrás do trecho. */
function* pixelsDe(foto: PNG, t: Trecho): Generator<number> {
  const [cos, sen] = [Math.cos(t.angulo), Math.sin(t.angulo)];
  // Percorre o trecho no eixo do próprio texto: na caixa reta de um texto girado entrariam a borda e o que está em volta.
  for (let v = -t.h / 2 + 0.5; v < t.h / 2; v++) for (let u = -t.w / 2 + 0.5; u < t.w / 2; u++) {
    const x = Math.floor(t.cx + u * cos - v * sen), y = Math.floor(t.cy + u * sen + v * cos);
    if (x < 1 || y < 1 || x >= foto.width - 1 || y >= foto.height - 1) continue;
    yield (y * foto.width + x) * 4;
  }
}

/** Pior razão do trecho, só nos pixels em que a sonda aparece. Nulo quando o trecho está coberto. */
function medirTrecho(semTexto: PNG, sonda: PNG, pintado: PNG, t: Trecho): { razao: number; visto: Rgb; fundo: Rgb } | null {
  const distancia = (i: number, r: number, g: number, b: number) => Math.abs(semTexto.data[i] - r) + Math.abs(semTexto.data[i + 1] - g) + Math.abs(semTexto.data[i + 2] - b);
  const aparece = (i: number) => distancia(i, sonda.data[i], sonda.data[i + 1], sonda.data[i + 2]) > VISIVEL * distancia(i, 255, 0, 255);
  const linha = semTexto.width * 4;
  const pixels: { razao: number; i: number }[] = [];
  for (const i of pixelsDe(semTexto, t)) {
    // Pixel na beira do trecho ou de quem o cobre é meio a meio: não conta.
    if (aparece(i) && aparece(i - 4) && aparece(i + 4) && aparece(i - linha) && aparece(i + linha)) pixels.push({ razao: razaoDe(luminancia(pintado, i), luminancia(semTexto, i)), i });
  }
  if (pixels.length < 4) return null;
  pixels.sort((a, b) => a.razao - b.razao);
  const { razao, i } = pixels[Math.floor(pixels.length * PERCENTIL)];
  return { razao, visto: pixel(pintado, i), fundo: pixel(semTexto, i) };
}

/** Prepara a foto sem texto. `-webkit-text-fill-color` apaga a letra sem mexer em ícone e borda com `currentColor`. */
async function esconderTexto(page: Page): Promise<() => Promise<void>> {
  const estilo = await page.addStyleTag({
    content: `*, *::before, *::after, *::placeholder { -webkit-text-fill-color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important; caret-color: transparent !important; transition: none !important; scroll-snap-type: none !important; }
      svg text, svg tspan { fill: transparent !important; stroke: transparent !important; }`,
  });
  return () => estilo.evaluate((e) => (e as Element).remove());
}

/** Guarda cor e tamanho de cada texto antes de escondê-lo. Devolve quantos são. */
function catalogar(page: Page): Promise<number> {
  return page.evaluate((naFoto) => {
    const tela = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const lidas = new Map<string, number[]>();
    const lerCor = (css: string) => {
      if (!lidas.has(css)) { tela.clearRect(0, 0, 1, 1); tela.fillStyle = css; tela.fillRect(0, 0, 1, 1); lidas.set(css, [...tela.getImageData(0, 0, 1, 1).data]); }
      return lidas.get(css)!;
    };
    const ignorado = (e: Element) => !!e.closest(`[aria-hidden="true"], [inert], :disabled, ${naFoto}`)
      || (e instanceof HTMLElement && !!(e.closest("label") as HTMLLabelElement | null)?.control?.matches(":disabled"));
    const recortaFundo = (e: Element | null): boolean => !!e && (getComputedStyle(e).backgroundClip.includes("text") || recortaFundo(e.parentElement));
    const itens: Record<string, unknown>[] = [];
    const guardar = (el: Element, no: Text | null, texto: string, pseudo?: string) => {
      const s = getComputedStyle(el, pseudo);
      if (ignorado(el) || getComputedStyle(el).visibility !== "visible") return;
      let opacidade = 1;
      for (let p: Element | null = el; p; p = p.parentElement) opacidade *= Number(getComputedStyle(p).opacity);
      if (opacidade < 0.02) return;
      const pintura = el instanceof SVGElement ? s.fill : s.webkitTextFillColor;
      const semCor = recortaFundo(el) ? "pintado com background-clip: text" : pintura.startsWith("url") ? "pintado com degradê de svg" : null;
      const [r, g, b, a] = semCor || pintura === "none" ? [0, 0, 0, 0] : lerCor(pintura);
      const alfa = a / 255 * (pseudo ? Number(s.opacity) : 1);
      if (!semCor && alfa < 0.02) return;
      const tamanho = parseFloat(s.fontSize);
      const classe = [...el.classList].slice(0, 2).join(".");
      const pai = el.parentElement?.classList[0];
      itens.push({ el, no, texto: texto.slice(0, 60), alvo: `${pai ? `.${pai} > ` : ""}${el.tagName.toLowerCase()}${classe ? `.${classe}` : ""}`, cor: `rgb(${r} ${g} ${b} / ${alfa})`, grande: tamanho >= 24 || (tamanho >= 18.66 && Number(s.fontWeight) >= 700), fora: el.closest('[aria-disabled="true"]') ? "desabilitado (aria-disabled)" : semCor });
    };
    const nos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = nos.nextNode() as Text | null; n; n = nos.nextNode() as Text | null) {
      const texto = n.data.replace(/\s+/g, " ").trim();
      const pai = n.parentElement;
      if (texto && pai && !pai.closest("script, style, noscript, textarea, select")) guardar(pai, n, texto);
    }
    for (const c of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("textarea, select, input:not([type=hidden], [type=checkbox], [type=radio], [type=range], [type=file], [type=color])")) {
      if (c instanceof HTMLSelectElement) guardar(c, null, c.selectedOptions[0]?.text ?? "");
      else if (c.value) guardar(c, null, c.value);
      else if (c.placeholder) guardar(c, null, c.placeholder, "::placeholder");
    }
    (window as unknown as { __medidor: object[] }).__medidor = itens;
    return itens.length;
  }, NA_FOTO);
}

type Item = { el: Element; no: Text | null; texto: string; alvo: string; cor: string; grande: boolean; fora: string | null };

/** Retângulos dos textos pedidos que caem na janela, na posição atual das rolagens. Quem cobre o quê, a sonda responde. */
function naJanela(page: Page, chaves: number[]): Promise<Trecho[]> {
  return page.evaluate((chaves) => {
    const anguloDe = (el: Element) => {
      let m = new DOMMatrix();
      for (let p: Element | null = el; p; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.rotate !== "none") m = new DOMMatrix(`rotate(${s.rotate})`).multiply(m);
        if (s.transform !== "none") m = new DOMMatrix(s.transform).multiply(m);
      }
      return Math.atan2(m.b, m.a);
    };
    /** Largura e altura do texto antes do giro, a partir da caixa reta que o navegador devolve. */
    const semGiro = (r: DOMRect, angulo: number) => {
      const c = Math.abs(Math.cos(angulo)), s = Math.abs(Math.sin(angulo)), d = c * c - s * s;
      return Math.abs(d) < 0.2 ? { w: r.width / 2, h: r.height / 4 } : { w: (r.width * c - r.height * s) / d, h: (r.height * c - r.width * s) / d };
    };
    return chaves.flatMap((chave) => {
      const t = (window as unknown as { __medidor: Item[] }).__medidor[chave];
      if (t.fora) return [];
      let rects: DOMRect[];
      if (t.no) { const r = document.createRange(); r.selectNodeContents(t.no); rects = [...r.getClientRects()]; }
      else {
        const c = t.el.getBoundingClientRect(), s = getComputedStyle(t.el);
        const e = parseFloat(s.paddingLeft), d = parseFloat(s.paddingRight), a = parseFloat(s.paddingTop), b = parseFloat(s.paddingBottom);
        rects = [new DOMRect(c.x + e, c.y + a, c.width - e - d, c.height - a - b)];
      }
      // Linha só parcialmente dentro da janela espera a próxima posição.
      rects = rects.filter((r) => r.width >= 2 && r.height >= 4 && r.right > 0 && r.left < innerWidth && r.top + r.height * 0.2 >= 0 && r.bottom - r.height * 0.2 <= innerHeight);
      const angulo = rects.length ? anguloDe(t.el) : 0;
      return rects.map((r) => {
        const { w, h } = semGiro(r, angulo);
        // Só a faixa das letras: a caixa da linha encosta em borda e em canto arredondado, que não ficam atrás do texto.
        return { chave, texto: t.texto, alvo: t.alvo, cor: t.cor, grande: t.grande, cx: r.x + r.width / 2, cy: r.y + r.height / 2, w, h: h * 0.6, angulo };
      });
    });
  }, chaves);
}

/** Pinta a caixa inteira dos textos, na mesma camada da letra: `::highlight` no texto, sombra interna no campo e contorno grosso no svg. Sem chaves, limpa. */
const pintar = (page: Page, chaves: number[], sonda?: string) => page.evaluate(({ chaves, sonda }) => {
  const itens = (window as unknown as { __medidor: Item[] }).__medidor;
  document.querySelector("style[data-medidor-tinta]")?.remove();
  document.querySelectorAll("[data-medidor]").forEach((e) => e.removeAttribute("data-medidor"));
  CSS.highlights.clear();
  if (!chaves.length) return;
  const cores = [...new Set(chaves.map((c) => sonda ?? itens[c].cor))];
  for (const [n, cor] of cores.entries()) {
    const faixas: Range[] = [];
    for (const { el, no } of chaves.map((c) => itens[c]).filter((i) => (sonda ?? i.cor) === cor)) {
      if (no && !(el instanceof SVGElement)) { const r = document.createRange(); r.selectNodeContents(no); faixas.push(r); }
      else el.setAttribute("data-medidor", String(n));
    }
    CSS.highlights.set(`medidor-${n}`, new Highlight(...faixas));
  }
  const tinta = document.createElement("style");
  tinta.setAttribute("data-medidor-tinta", "");
  tinta.textContent = cores.map((cor, n) => `::highlight(medidor-${n}) { background-color: ${cor}; }
    :is(input, textarea, select)[data-medidor="${n}"] { box-shadow: inset 0 0 0 9999px ${cor} !important; }
    svg [data-medidor="${n}"] { stroke: ${cor} !important; stroke-width: 10px !important; }`).join("\n");
  document.head.append(tinta);
}, { chaves, sonda });

/** Separa em rodadas os trechos que se sobrepõem: na mesma foto, a sonda do texto de cima passaria por texto de baixo. */
function rodadas(trechos: Trecho[]): Trecho[][] {
  const caixa = (t: Trecho) => { const c = Math.abs(Math.cos(t.angulo)), s = Math.abs(Math.sin(t.angulo)); return { w: t.w * c + t.h * s, h: t.w * s + t.h * c }; };
  const batem = (a: Trecho, b: Trecho) => { const [p, q] = [caixa(a), caixa(b)]; return a.chave !== b.chave && Math.abs(a.cx - b.cx) * 2 < p.w + q.w && Math.abs(a.cy - b.cy) * 2 < p.h + q.h; };
  const grupos: Trecho[][] = [];
  for (const chave of new Set(trechos.map((t) => t.chave))) {
    const meus = trechos.filter((t) => t.chave === chave);
    const livre = grupos.find((g) => !g.some((a) => meus.some((b) => batem(a, b))));
    if (livre) livre.push(...meus); else grupos.push(meus);
  }
  return grupos;
}

/** Volta ao começo a página e as áreas com rolagem. */
const aoTopo = (page: Page) => page.evaluate(() => {
  for (const e of [document.scrollingElement!, ...document.querySelectorAll("body *")]) if (e.scrollTop || e.scrollLeft) e.scrollTo({ top: 0, left: 0, behavior: "instant" });
});

/**
 * Vai para a próxima posição, de 70% em 70%: primeiro corre de lado as áreas à vista, depois as desce, e só então desce a página.
 * Assim um carrossel no meio da página começa do primeiro cartão quando a página chega nele. Falso no fim de tudo.
 */
const avancar = (page: Page) => page.evaluate(async () => {
  const raiz = document.scrollingElement!;
  const vistas = ((window as unknown as { __percorridas?: Set<string> }).__percorridas ??= new Set());
  const areas = [...document.querySelectorAll("body *")].filter((e) => e !== raiz && (e.scrollHeight - e.clientHeight >= 2 || e.scrollWidth - e.clientWidth >= 2)).flatMap((e, n) => {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth || !r.height) return [];
    const inteira = r.top >= -1 && r.bottom <= innerHeight + 1;
    return [{ e, n, inteira, x: /auto|scroll/.test(s.overflowX), y: /auto|scroll/.test(s.overflowY) }];
  });
  const andar = (e: Element, eixo: "x" | "y") => {
    const antes = eixo === "x" ? e.scrollLeft : e.scrollTop;
    e.scrollBy({ [eixo === "x" ? "left" : "top"]: (eixo === "x" ? e.clientWidth : e.clientHeight) * 0.7, behavior: "instant" });
    return (eixo === "x" ? e.scrollLeft : e.scrollTop) > antes;
  };
  const correr = (eixo: "x" | "y") => {
    // A área que já foi do começo ao fim inteira à vista não precisa correr de novo na próxima posição da página.
    const minhas = areas.filter((a) => a[eixo] && !vistas.has(`${eixo}${a.n}`));
    if (minhas.map((a) => andar(a.e, eixo)).some(Boolean)) return true;
    for (const a of minhas) { if (a.inteira) vistas.add(`${eixo}${a.n}`); a.e.scrollTo({ [eixo === "x" ? "left" : "top"]: 0, behavior: "instant" }); }
    return false;
  };
  const andou = correr("x") || correr("y") || andar(raiz, "y") || andar(raiz, "x");
  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  return andou;
});

const fotografar = async (page: Page) => PNG.sync.read(await page.screenshot({ animations: "disabled", scale: "css" }));

/** Por que cada texto ficou sem medida. A lista do que se aceita é esta; o resto é falha do medidor ou da tela. */
function classificar(page: Page, chaves: number[]): Promise<(SemMedida & { chave: number })[]> {
  return page.evaluate(({ chaves, folha }) => {
    const soParaLeitor = (e: Element | null): boolean => !!e && (e.matches(".rv-sr-only, .sr-only") || getComputedStyle(e).clip === "rect(0px, 0px, 0px, 0px)" || soParaLeitor(e.parentElement));
    const quemCobre = (el: Element) => {
      const r = el.getBoundingClientRect();
      const x = Math.min(Math.max(r.x + r.width / 2, 0), innerWidth - 1);
      const topo = document.elementFromPoint(x, r.y + r.height / 2);
      return (seletor: string) => { const c = topo?.closest(seletor); return !!c && !c.contains(el); };
    };
    return chaves.map((chave) => {
      const { el, texto, alvo, fora } = (window as unknown as { __medidor: Item[] }).__medidor[chave];
      const fechada = el.closest("details:not([open])");
      const motivo = fora === "desabilitado (aria-disabled)" ? fora
        : el.closest(".rv-skip") ? "atalho de teclado, só aparece com foco"
        : soParaLeitor(el) ? "só para leitor de tela"
        : fechada && !el.closest("summary") ? "pergunta fechada"
        : /^[·•]$/.test(texto) ? "separador"
        : fora ? null
        : quemCobre(el)(folha) ? "atrás de folha aberta"
        : el.closest(".rv-print") && quemCobre(el)(".rv-print") ? "legenda sob outra cópia do monte" : null;
      return { chave, texto, alvo, motivo: motivo ?? fora ?? "nunca ficou à vista", aceito: !!motivo };
    });
  }, { chaves, folha: FOLHA });
}

/** Mede todo texto da página, rolando até o fim. Uma medida por texto: a pior. */
export async function medirContraste(page: Page): Promise<{ medidas: Medida[]; semMedida: SemMedida[] }> {
  const total = await catalogar(page);
  const mostrarTexto = await esconderTexto(page);
  const janela = page.viewportSize()!;
  const piores = new Map<number, Medida>();
  const percorrer = async (chaves: number[]) => {
    await page.evaluate(() => { delete (window as unknown as { __percorridas?: object }).__percorridas; });
    await aoTopo(page);
    let posicoes = 0;
    do {
      const trechos = await naJanela(page, chaves);
      if (!trechos.length) continue;
      await pintar(page, []);
      const semTexto = await fotografar(page);
      for (const grupo of rodadas(trechos)) {
        const pintadas = [...new Set(grupo.map((t) => t.chave))];
        await pintar(page, pintadas, "#f0f");
        const sonda = await fotografar(page);
        await pintar(page, pintadas);
        const pintado = await fotografar(page);
        for (const t of grupo) {
          const m = medirTrecho(semTexto, sonda, pintado, t);
          const razao = m && Math.floor(m.razao * 100) / 100;
          if (!m || razao === null || (piores.get(t.chave)?.razao ?? Infinity) <= razao) continue;
          piores.set(t.chave, { texto: t.texto, alvo: t.alvo, razao, minimo: t.grande ? 3 : 4.5, cor: hex(m.visto), fundo: hex(m.fundo) });
        }
      }
      await pintar(page, []);
    } while (++posicoes < MAX_POSICOES && await avancar(page));
    if (posicoes === MAX_POSICOES) throw new Error("A página rolou além do limite do medidor");
    await aoTopo(page);
  };
  const pendentes = (chaves: number[]) => classificar(page, chaves.filter((c) => !piores.has(c)));
  try {
    const todas = Array.from({ length: total }, (_, i) => i);
    await percorrer(todas);
    let semMedida = await pendentes(todas);
    const cortadas = semMedida.filter((s) => s.motivo === "nunca ficou à vista").map((s) => s.chave);
    if (cortadas.length) {
      // Só o que faltou: na janela alta a folha presa embaixo descobriria o fundo, que na tela real fica coberto.
      await page.setViewportSize({ width: janela.width, height: janela.height * JANELA_ALTA });
      await assentar(page);
      await percorrer(cortadas);
      const ainda = await pendentes(cortadas);
      semMedida = [...semMedida.filter((s) => !cortadas.includes(s.chave)), ...ainda];
    }
    return { medidas: [...piores.values()], semMedida: semMedida.map(({ texto, alvo, motivo, aceito }) => ({ texto, alvo, motivo, aceito })) };
  } finally {
    await mostrarTexto();
    if (page.viewportSize()!.height !== janela.height) { await page.setViewportSize(janela); await aoTopo(page); }
  }
}

export const reprovadas = (medidas: Medida[]) => medidas.filter((m) => m.razao < m.minimo).sort((a, b) => a.razao - b.razao);
export const descrever = (m: Medida) => `${m.razao.toFixed(2)}:1 (mínimo ${m.minimo}) "${m.texto}" em ${m.alvo}, ${m.cor} sobre ${m.fundo}`;
/** Texto sem medida e sem motivo aceito: conta como falha. */
export const naoMedidas = (semMedida: SemMedida[]) => semMedida.filter((s) => !s.aceito).map((s) => `não deu para medir "${s.texto}" em ${s.alvo}: ${s.motivo}`);
