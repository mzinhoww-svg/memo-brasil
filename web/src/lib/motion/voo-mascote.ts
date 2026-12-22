import { useEffect, type RefObject } from "react";
import type { Wrap } from "@/domain/options";
import { EASE, reduced } from "./revela-motion";

/** Sem tela que receba a câmera nesse prazo (rede lenta, outra página), ela some sozinha. */
const PRAZO_MS = 3000;
let voo: { id: Wrap; el: HTMLImageElement; prazo: ReturnType<typeof setTimeout> } | undefined;

function sumir(el: HTMLImageElement): void {
  void el.animate({ opacity: 0 }, { duration: 200, fill: "forwards" }).finished.then(() => el.remove(), () => el.remove());
}

/** A câmera escolhida no site sai do palco e fica na tela enquanto a criação abre. A navegação não espera por ela. */
export function decolar(id: Wrap, src: string, de: { x: number; y: number; largura: number }): void {
  if (reduced() || typeof document.body.animate !== "function") return;
  if (voo) { clearTimeout(voo.prazo); voo.el.remove(); }
  const el = document.createElement("img");
  el.src = src;
  el.alt = "";
  el.setAttribute("aria-hidden", "true");
  el.dataset.testid = "mascote-em-voo";
  el.style.cssText = `position:fixed;left:${de.x - de.largura / 2}px;top:${de.y}px;width:${de.largura}px;height:auto;translate:0 -50%;max-width:none;z-index:90;pointer-events:none`;
  document.body.append(el);
  el.animate([{ transform: "none" }, { transform: "translateY(-14px) rotate(-5deg)" }], { duration: 260, easing: EASE.out, fill: "forwards" });
  voo = { id, el, prazo: setTimeout(() => { voo = undefined; sumir(el); }, PRAZO_MS) };
}

/** Embalagem que está chegando do site, para a tela já abrir com ela marcada. */
export const embalagemEmVoo = (): Wrap | undefined => voo?.id;

/** A tela que recebe a câmera: a que veio do site pousa nela e dá lugar à imagem da tela. */
export function usePouso(alvo: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const v = voo, destino = alvo.current;
    if (!v || !destino) return;
    voo = undefined;
    clearTimeout(v.prazo);
    const a = v.el.getBoundingClientRect(), b = destino.getBoundingClientRect();
    if (!b.width) return sumir(v.el);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    destino.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: 520, easing: "linear" });
    v.el.animate([{ transform: "translateY(-14px) rotate(-5deg)", opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: `translate(${dx}px, ${dy - 14}px) scale(${b.width / a.width})`, opacity: 0 }], { duration: 520, easing: EASE.inout, fill: "forwards" })
      .finished.then(() => v.el.remove(), () => v.el.remove());
  }, [alvo]);
}
