import { EASE, reduced } from "./revela-motion";

const DIGITO = /\d/;

/** Dígitos por onde cada casa passa, do antigo ao novo: sobe ou desce contando, no máximo nove passos. Casa que não muda fica fora. Alinha pela direita. */
export function passosDosDigitos(de: string, para: string): (string[] | null)[] {
  return [...para].map((novo, i) => {
    if (!DIGITO.test(novo)) return null;
    const antigo = de[de.length - para.length + i];
    const a = antigo !== undefined && DIGITO.test(antigo) ? Number(antigo) : 0, b = Number(novo);
    if (antigo === novo) return null;
    const passo = b >= a ? 1 : -1;
    return Array.from({ length: Math.abs(b - a) + 1 }, (_, k) => String(a + k * passo));
  });
}

/**
 * `el` já mostra `para` como texto comum. Por cima dele, uma cópia de cada dígito rola do valor antigo até o novo e some.
 * Parada, a tela é só o texto: nada muda para o leitor de tela, para a busca nem para quem pede menos movimento. Devolve quem desfaz.
 */
export function rolarDigitos(el: HTMLElement, de: string, para: string): () => void {
  const texto = el.firstChild;
  if (de === para || reduced() || texto?.nodeType !== Node.TEXT_NODE || typeof el.animate !== "function") return () => undefined;
  const base = el.getBoundingClientRect(), cor = getComputedStyle(el).color, alto = base.height;
  if (!alto) return () => undefined;
  const camada = document.createElement("span");
  camada.setAttribute("aria-hidden", "true");
  camada.dataset.rolando = "";
  camada.style.cssText = `position:absolute;inset:0;color:${cor};pointer-events:none`;
  const fitas: Animation[] = [];
  passosDosDigitos(de, para).forEach((passos, i) => {
    const r = document.createRange();
    r.setStart(texto, i); r.setEnd(texto, i + 1);
    const c = r.getBoundingClientRect(), casa = document.createElement("span"), fita = document.createElement("span");
    casa.style.cssText = `position:absolute;top:0;left:${c.left - base.left}px;width:${c.width}px;height:${alto}px;overflow:clip;overflow-clip-margin:0px;letter-spacing:0`;
    fita.style.cssText = "display:block";
    for (const d of passos ?? [para[i]]) {
      const linha = document.createElement("span");
      linha.textContent = d;
      linha.style.cssText = `display:flex;justify-content:center;align-items:center;height:${alto}px;white-space:pre`;
      fita.append(linha);
    }
    casa.append(fita); camada.append(casa);
    if (passos) fitas.push(fita.animate([{ transform: "none" }, { transform: `translateY(-${(passos.length - 1) * alto}px)` }], { duration: 480, easing: EASE.out, fill: "forwards" }));
  });
  const antes = el.style.cssText;
  el.style.position = "relative";
  el.style.color = "transparent";
  el.append(camada);
  let feito = false;
  const desfazer = () => { if (feito) return; feito = true; camada.remove(); el.style.cssText = antes; fitas.forEach((f) => f.cancel()); };
  void Promise.all(fitas.map((f) => f.finished)).then(desfazer, desfazer);
  return desfazer;
}
