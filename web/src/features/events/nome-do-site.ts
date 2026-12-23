/** Nome da festa digitado na home, para a criação já abrir com ele. Vale só nesta aba e nunca vai no endereço. */
const CHAVE = "revela:nome-da-festa";
/** O mesmo limite do nome na criação. */
export const NOME_MAX = 60;

export function guardarNome(nome: string): void {
  try {
    const limpo = nome.trim().slice(0, NOME_MAX);
    if (limpo) sessionStorage.setItem(CHAVE, limpo);
    else sessionStorage.removeItem(CHAVE);
  } catch { /* sem armazenamento, a pessoa digita de novo na criação */ }
}

export function lerNome(): string {
  try {
    return (sessionStorage.getItem(CHAVE) ?? "").slice(0, NOME_MAX);
  } catch {
    return "";
  }
}

export const apagarNome = (): void => guardarNome("");
