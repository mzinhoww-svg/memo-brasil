/** Preferência de vibração (disparo e revelação, em lib/motion/revela-motion.ts), desligável em Você. */
export const VIBRAR_KEY = "rv-vibrar";

export function vibrarLigado(): boolean {
  try { return window.localStorage.getItem(VIBRAR_KEY) !== "0"; } catch { return true; }
}
export function setVibrarLigado(on: boolean): void {
  try { window.localStorage.setItem(VIBRAR_KEY, on ? "1" : "0"); } catch { /* sem armazenamento: vale o padrão */ }
}
export function podeVibrar(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}
