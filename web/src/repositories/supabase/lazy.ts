import type { Repositories } from "@/repositories/types";
import { maybeHasSession } from "@/lib/supabase/session-hint";

type Group = keyof Repositories;
type MethodsOf<G extends Group> = keyof Required<Repositories[G]>;
type Missing<G extends Group, L extends readonly string[]> = Exclude<MethodsOf<G>, L[number]>;

/**
 * Todos os métodos do adaptador do Supabase (`index.ts`), opcionais incluídos: ele implementa `join`, `listMine`,
 * `revealNow`, `setBlocked`, `report`, `downloadAllowed`, `attachThumb` e `getUrls`, então o proxy também os expõe e o
 * código que testa `repos.events.join` etc. vê o mesmo que veria no adaptador. `lazy.test.ts` confere que as listas
 * batem com as chaves do adaptador; `Covers` abaixo quebra a compilação se um método novo entrar na interface sem entrar aqui.
 */
const METHODS = {
  events: ["preview", "counts", "join", "revealNow", "list", "listMine", "get", "getByCode", "save", "remove"],
  participants: ["setBlocked", "listByEvent", "count", "get", "put", "remove", "removeByEvent"],
  photos: ["report", "downloadAllowed", "listByEvent", "get", "count", "page", "begin", "attach", "attachThumb", "finalize", "pending", "add", "getUrl", "getUrls", "update", "getData", "remove", "removeByEvent"],
  reactions: ["listByEvent", "put", "remove", "removeByPhoto", "removeByEvent"],
  invitations: ["listByEvent", "put", "remove", "removeByEvent"],
  users: ["current", "save", "clear", "known", "switchTo"],
} as const satisfies { [G in Group]: readonly MethodsOf<G>[] };

type Covers = { [G in Group]: Missing<G, (typeof METHODS)[G]> }[Group];
const covers: [Covers] extends [never] ? true : never = true;
void covers;

export const LAZY_SUPABASE_METHODS: { readonly [G in Group]: readonly string[] } = METHODS;

type AnyFn = (...args: unknown[]) => Promise<unknown>;

/**
 * Repositórios do Supabase com o SDK carregado sob demanda: o pacote (`@supabase/ssr` + `supabase-js` + o adaptador) só
 * é baixado na primeira chamada de um método, e uma vez só. Todo método do contrato já é assíncrono, então quem chama
 * não percebe a diferença.
 *
 * `users.current()` e `users.known()` sem sessão possível (`maybeHasSession`) respondem sem baixar nada: é o caso do
 * visitante da home, que só precisa do SDK quando entra (Google, e-mail) ou abre um convite.
 */
export function createLazySupabaseRepositories(): Repositories {
  let loading: Promise<Repositories> | undefined;
  const load = () =>
    (loading ??= Promise.all([import("./index"), import("@/lib/supabase/client")])
      .then(([adapter, client]) => adapter.createSupabaseRepositories(client.browserSupabase()))
      .catch((e: unknown) => {
        loading = undefined; // falha de rede ao baixar o pedaço: a próxima chamada tenta de novo
        throw e;
      }));

  const out = {} as Record<Group, Record<string, AnyFn>>;
  for (const group of Object.keys(METHODS) as Group[]) {
    const g: Record<string, AnyFn> = {};
    for (const m of METHODS[group]) {
      g[m] = async (...args) => {
        const real = (await load())[group] as unknown as Record<string, AnyFn>;
        return real[m].call(real, ...args);
      };
    }
    out[group] = g;
  }
  // a home chama current() e known() ao abrir (`loadIdentity`): sem sessão possível, as duas respondem sem baixar o SDK
  // (sem sessão não há pessoa atual, e na nuvem `known()` é sempre vazio: não há troca de pessoa)
  const { current, known } = out.users;
  out.users.current = async () => (maybeHasSession() ? current() : undefined);
  out.users.known = async () => (maybeHasSession() ? known() : []);
  return out as unknown as Repositories;
}
