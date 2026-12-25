import { supabaseConfig } from "@/lib/supabase/env";
import type { Artigo, ArtigoResumo, Correcoes } from "./tipos";

/** Banco do blog por RPC (servidor). A leitura é pública; a escrita passa pelo segredo do webhook, que o banco confere. */
const LIMITE_MS = 8_000;

async function rpc<T>(nome: string, args: object, cache: RequestInit & { next?: { revalidate: number; tags: string[] } } = { cache: "no-store" }): Promise<T> {
  const cfg = supabaseConfig();
  if (!cfg) throw new Error("Supabase não configurado");
  const r = await fetch(`${cfg.url}/rest/v1/rpc/${nome}`, {
    method: "POST", headers: { apikey: cfg.key, "Content-Type": "application/json" }, body: JSON.stringify(args), signal: AbortSignal.timeout(LIMITE_MS), ...cache,
  });
  if (!r.ok) throw new Error(`${nome}: HTTP ${r.status}`);
  return (await r.json()) as T;
}

/** Artigo com data de publicação no futuro está na fila: só aparece quando a hora chega. O minuto de folga cobre relógios de servidores diferentes. */
const noAr = (a: Pick<Artigo, "published_at">) => Date.parse(a.published_at) <= Date.now() + 60_000;

/** Sem cache: o artigo aparece no instante em que é gravado (ou na hora marcada). Lança se o banco falhar, porque a página não pode dizer "não existe". */
export async function lerArtigo(slug: string): Promise<Artigo | null> {
  if (!supabaseConfig() || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const a = await rpc<Artigo | null>("blog_artigo", { p_slug: slug });
  return a && noAr(a) ? a : null;
}

/** Mais novos primeiro. */
export async function listarArtigos(): Promise<ArtigoResumo[]> {
  return supabaseConfig() ? (await rpc<ArtigoResumo[]>("blog_lista", {})).filter(noAr) : [];
}

export const TAG_CORRECOES = "blog-correcoes";

/** Correções de uma página fixa. Ficam em cache com a página (o webhook renova na hora). Na falha a página sai como é no código. */
export async function lerCorrecoesDaPagina(caminho: string): Promise<Correcoes> {
  if (!supabaseConfig()) return {};
  try {
    return (await rpc<Correcoes | null>("blog_pagina", { p_caminho: caminho }, { next: { revalidate: 3600, tags: [TAG_CORRECOES] } })) ?? {};
  } catch { return {}; }
}

export const indexNowVale = (chave: string): Promise<boolean> => rpc<boolean>("blog_indexnow", { p_chave: chave });

export const escrever = <T>(acao: string, p: object): Promise<T> =>
  rpc<T>("blog_escrever", { p_segredo: process.env.SORANK_WEBHOOK_SECRET ?? "", p_acao: acao, p });
