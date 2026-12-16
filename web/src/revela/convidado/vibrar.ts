/** Vibração curta só no disparo e na revelação, onde o aparelho tiver (`navigator.vibrate`), e desligável em Você. */
export const VIBRAR_KEY = "rv-vibrar";
const PADROES = { disparo: 12, revelacao: [20, 60, 30] } as const;

export function vibrarLigado(): boolean {
  try { return window.localStorage.getItem(VIBRAR_KEY) !== "0"; } catch { return true; }
}
export function setVibrarLigado(on: boolean): void {
  try { window.localStorage.setItem(VIBRAR_KEY, on ? "1" : "0"); } catch { /* sem armazenamento: vale o padrão */ }
}
export function podeVibrar(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}
export function vibrar(momento: keyof typeof PADROES): void {
  if (!podeVibrar() || !vibrarLigado()) return;
  if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try { navigator.vibrate(PADROES[momento] as number | number[]); } catch { /* sem permissão: segue sem vibrar */ }
}
