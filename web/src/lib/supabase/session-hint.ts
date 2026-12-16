import { supabaseConfig } from "./env";

/**
 * Pode existir uma sessão do Supabase neste navegador? Responde sem carregar o SDK (~60 KB comprimidos), para a home e as
 * páginas públicas não baixarem o cliente só para descobrir que o visitante não entrou.
 *
 * O cliente do navegador (`@supabase/ssr`, `createBrowserClient` em `client.ts`, sem opções de cookie) guarda a sessão no
 * cookie `sb-<ref do projeto>-auth-token`, partido em `.0`, `.1`... quando grande. Sem nenhum cookie com esse prefixo, o SDK
 * também não acharia sessão. A URL de retorno do login (`?code=`, `#access_token=`) conta como sessão possível, porque o
 * SDK a troca por uma sessão ao iniciar.
 *
 * Erra só para o lado de "pode": com qualquer dúvida (sem configuração, URL inválida, fora do navegador) devolve `true` e
 * quem chama carrega o SDK como antes. Decide só a interface; a segurança continua no servidor (RLS com o JWT).
 */
export function maybeHasSession(): boolean {
  if (typeof document === "undefined") return true;
  const cfg = supabaseConfig();
  if (!cfg) return true;
  let ref: string;
  try {
    ref = new URL(cfg.url).hostname.split(".")[0];
  } catch {
    return true;
  }
  const prefix = `sb-${ref}-auth-token`;
  if (document.cookie.split(";").some((c) => c.trim().startsWith(prefix))) return true;
  const { search, hash } = window.location;
  return /[?&](code|error_description)=/.test(search) || /(access_token|error_description)=/.test(hash);
}
