import { flushSync } from "react-dom";

type Doc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

/** Movimento reduzido pedido pelo sistema: troca o voo por aparecer. */
export function reducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** O navegador troca de tela com View Transitions e a pessoa não pediu menos movimento. */
export function podeTransitar(): boolean {
  return typeof document !== "undefined" && typeof (document as Doc).startViewTransition === "function" && !reducedMotion();
}

/**
 * Troca de estado com View Transitions onde o navegador tem a API (e o sistema não pede menos movimento).
 * Sem a API: a troca acontece na hora, sem animação nenhuma (queda limpa). `before`/`after` marcam e desmarcam o
 * elemento compartilhado no DOM (o nome precisa estar só no "antes" e só no "depois").
 */
export function withTransition(update: () => void, opts: { before?: () => void; after?: () => void } = {}): Promise<void> {
  const d = typeof document === "undefined" ? undefined : (document as Doc);
  if (!d?.startViewTransition || reducedMotion()) {
    update();
    opts.after?.();
    return Promise.resolve();
  }
  opts.before?.();
  const t = d.startViewTransition(() => {
    flushSync(update);
    opts.after?.();
  });
  return t.finished.catch(() => undefined);
}

/** Nome do elemento compartilhado (a foto que cresce para a tela cheia e volta para o mesmo lugar). */
export const SHARED_PHOTO = "cv-foto";

/** Marca a miniatura da foto `id` (dentro de `root`) como o elemento compartilhado, ou desmarca todas. */
export function markThumb(root: ParentNode | null | undefined, id: string | undefined): void {
  if (!root) return;
  root.querySelectorAll<HTMLElement>("[data-cv-photo]").forEach((el) => {
    el.style.viewTransitionName = id !== undefined && el.dataset.cvPhoto === id ? SHARED_PHOTO : "";
  });
}
