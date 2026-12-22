/** Assistente com as escolhas feitas na home (`embalagem`, `plano`), para elas sobreviverem ao login. O resto da query fica de fora. */
export function nextDoAssistente(query: string): string {
  const atual = new URLSearchParams(query), leva = new URLSearchParams();
  for (const nome of ["embalagem", "plano"]) {
    const valor = atual.get(nome);
    if (valor && /^[a-z][a-z0-9_]{1,31}$/.test(valor)) leva.set(nome, valor);
  }
  return leva.size ? `/criar?${leva}` : "/criar";
}

/** Destinos OAuth só podem permanecer no site, inclusive após decodificação. */
export function safeNextPath(value: string | null): string {
  const original = value ?? "/";
  let decoded = original;
  for (;;) {
    if (!decoded.startsWith("/") || decoded.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(decoded)) return "/";
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) return original;
      decoded = next;
    } catch { return "/"; }
  }
}
