import { EASE, reduced } from "@/lib/motion/revela-motion";

/** Resolve quando metade do quadro já está à vista, acima do botão fixo (ou já passou dela: quem rola rápido não perde o fim da cena). */
function chega(el: Element, sinal: AbortSignal): Promise<void> {
  return new Promise((ok) => {
    const io = new IntersectionObserver(([e]) => { if (e.intersectionRatio >= 0.5) { io.disconnect(); ok(); } }, { rootMargin: "100000px 0px -12% 0px", threshold: 0.5 });
    io.observe(el);
    sinal.addEventListener("abort", () => io.disconnect(), { once: true });
  });
}
const fim = (a: Animation) => a.finished.then(() => undefined, () => undefined);
const centro = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

/** A mesma foto sai da tela do celular, já do tamanho dela, e cai no lugar da cópia impressa. */
async function voarFoto(rolo: HTMLElement, tela: HTMLElement, copia: HTMLImageElement): Promise<void> {
  const quadro = copia.parentElement as HTMLElement, voo = copia.cloneNode() as HTMLImageElement;
  const larga = copia.offsetWidth, alta = copia.offsetHeight, de = centro(tela.getBoundingClientRect()), base = rolo.getBoundingClientRect();
  const x = quadro.offsetLeft + copia.offsetLeft, y = quadro.offsetTop + copia.offsetTop;
  const escala = tela.offsetHeight / alta, corte = Math.max(0, (1 - tela.offsetWidth / escala / larga) / 2) * 100;
  const inicio = `translate(${de.x - base.left - x - larga / 2}px, ${de.y - base.top - y - alta / 2}px)`;
  voo.style.cssText = `inset:auto;left:${x}px;top:${y}px;width:${larga}px;height:${alta}px;opacity:1;z-index:3;rotate:${getComputedStyle(copia).rotate}`;
  voo.dataset.voo = "";
  rolo.append(voo);
  await fim(voo.animate([
    { transform: `${inicio} rotate(5deg) scale(${escala})`, clipPath: `inset(0 ${corte}% round 20px)` },
    { transform: `${inicio} translateY(-10px) rotate(5deg) scale(${escala * 0.9})`, clipPath: `inset(0 ${corte}% round 20px)`, offset: 0.2, easing: EASE.inout },
    { transform: "none", clipPath: "inset(0 0% round 0px)" },
  ], { duration: 900 }));
  voo.remove();
}

/**
 * "Da mesa ao álbum": o QR é lido, o celular sai dele e fotografa, e a mesma foto cai revelada no terceiro quadro. Uma vez só.
 * O HTML já é o fim da cena. Só se esconde algo quando a seção ainda está abaixo da tela, e tudo volta se a cena for interrompida.
 */
export function encenarFesta(rolo: HTMLElement): () => void {
  const q = <T extends HTMLElement>(s: string) => rolo.querySelector<T>(s);
  const placa = q(".nv-placa"), leitura = q(".nv-leitura"), tel = q(".nv-tel"), clarao = q(".nv-tel-clarao"), copias = [...rolo.querySelectorAll<HTMLImageElement>(".nv-copia")], foto = copias.at(-1);
  if (reduced() || typeof IntersectionObserver === "undefined" || !placa || !leitura || !tel || !clarao || !foto || typeof tel.animate !== "function") return () => undefined;
  if (rolo.getBoundingClientRect().top < window.innerHeight) return () => undefined;
  const parar = new AbortController(), { signal } = parar;
  rolo.dataset.cena = "espera";
  void (async () => {
    await chega(placa.parentElement!, signal);
    if (signal.aborted) return;
    await fim(leitura.animate([{ opacity: 0, transform: "scale(1.35)" }, { opacity: 1, transform: "none", offset: 0.4 }, { opacity: 1, transform: "none", offset: 0.8 }, { opacity: 0, transform: "none" }], { duration: 800, easing: EASE.out }));
    await chega(tel.parentElement!, signal);
    if (signal.aborted) return;
    rolo.dataset.cena = "celular";
    const de = centro(placa.getBoundingClientRect()), ate = centro(tel.getBoundingClientRect());
    await fim(tel.animate([{ opacity: 0, transform: `translate(${(de.x - ate.x) * 0.45}px, ${(de.y - ate.y) * 0.45}px) rotate(-14deg) scale(.3)` }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: "none" }], { duration: 620, easing: EASE.out }));
    if (signal.aborted) return;
    await fim(clarao.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: "ease-out" }));
    await chega(foto.parentElement!, signal);
    if (signal.aborted) return;
    await voarFoto(rolo, tel, foto);
    if (signal.aborted) return;
    delete rolo.dataset.cena;
    copias.slice(0, -1).forEach((c, i) => c.animate([{ opacity: 0, transform: "translateY(-50px) rotate(12deg)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: i * 120, easing: EASE.out, fill: "backwards" }));
  })();
  return () => {
    parar.abort();
    rolo.querySelector("[data-voo]")?.remove();
    delete rolo.dataset.cena;
  };
}
