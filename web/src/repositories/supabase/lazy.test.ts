import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const browserSupabase = vi.fn();
vi.mock("@/lib/supabase/client", () => ({ browserSupabase }));

const ENV = { NEXT_PUBLIC_SUPABASE_URL: "https://abcdefgh.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pk" };
const clearCookies = () => document.cookie.split(";").forEach((c) => { document.cookie = `${c.split("=")[0].trim()}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`; });

beforeEach(() => {
  for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
  browserSupabase.mockReset();
  clearCookies();
  window.history.replaceState(null, "", "/");
});
afterEach(() => {
  vi.unstubAllEnvs();
  clearCookies();
});

describe("repositórios do Supabase sob demanda", () => {
  it("a lista de métodos do proxy é exatamente a do adaptador (opcionais incluídos)", async () => {
    const { createSupabaseRepositories } = await import("./index");
    const { LAZY_SUPABASE_METHODS } = await import("./lazy");
    const real = createSupabaseRepositories({} as never) as unknown as Record<string, Record<string, unknown>>;
    expect(Object.keys(LAZY_SUPABASE_METHODS).sort()).toEqual(Object.keys(real).sort());
    for (const [group, methods] of Object.entries(LAZY_SUPABASE_METHODS)) {
      expect([...methods].sort(), group).toEqual(Object.keys(real[group]).sort());
    }
  });

  it("visitante sem cookie de sessão: users.current() responde undefined sem criar o cliente", async () => {
    const { createLazySupabaseRepositories } = await import("./lazy");
    const repos = createLazySupabaseRepositories();
    await expect(repos.users.current()).resolves.toBeUndefined();
    await expect(repos.users.known()).resolves.toEqual([]);
    expect(browserSupabase).not.toHaveBeenCalled(); // nada do SDK para quem não entrou
    expect(repos.events.join).toBeTypeOf("function"); // os opcionais do adaptador continuam presentes
  });

  it("com o cookie de sessão (inteiro ou em partes), users.current() pergunta ao SDK", async () => {
    const getSession = vi.fn(async () => ({ data: { session: null } }));
    browserSupabase.mockReturnValue({ auth: { getSession } });
    const { createLazySupabaseRepositories } = await import("./lazy");
    for (const name of ["sb-abcdefgh-auth-token", "sb-abcdefgh-auth-token.0"]) {
      clearCookies();
      document.cookie = `${name}=x; path=/`;
      const repos = createLazySupabaseRepositories();
      await expect(repos.users.current()).resolves.toBeUndefined();
    }
    expect(getSession).toHaveBeenCalledTimes(2);
  });

  it("um cookie de outro projeto não conta como sessão", async () => {
    document.cookie = "sb-outroprojeto-auth-token=x; path=/";
    const { maybeHasSession } = await import("@/lib/supabase/session-hint");
    expect(maybeHasSession()).toBe(false);
  });

  it("a volta do login (?code= ou #access_token=) conta como sessão possível", async () => {
    const { maybeHasSession } = await import("@/lib/supabase/session-hint");
    window.history.replaceState(null, "", "/?code=abc");
    expect(maybeHasSession()).toBe(true);
    window.history.replaceState(null, "", "/#access_token=abc");
    expect(maybeHasSession()).toBe(true);
  });

  it("sem configuração, na dúvida, considera que pode haver sessão", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const { maybeHasSession } = await import("@/lib/supabase/session-hint");
    expect(maybeHasSession()).toBe(true);
  });

  it("o adaptador é criado uma vez só, mesmo com chamadas em paralelo", async () => {
    const rpc = vi.fn(async () => ({ data: { role: "membro", eventId: "e1" }, error: null }));
    browserSupabase.mockReturnValue({ rpc });
    const { createLazySupabaseRepositories } = await import("./lazy");
    const repos = createLazySupabaseRepositories();
    await Promise.all([repos.events.join!("ABCD2345", "Bia"), repos.events.join!("ABCD2345", "Leo")]);
    expect(browserSupabase).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledTimes(2);
  });
});
