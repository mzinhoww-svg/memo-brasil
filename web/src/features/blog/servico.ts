import { createHash, timingSafeEqual } from "node:crypto";
import { siteOrigin } from "@/lib/site";
import { escrever } from "./dados";
import { lerPagina, limparHtml, textoDe, type PaginaLida } from "./html";
import { caminhoDaUrl, enderecoDaImagem, PAGINAS, somarCorrecoes, type Artigo, type Correcoes, type RegraImagem } from "./tipos";
import { urlDoArtigo, verArtigo } from "./vista";

/**
 * Webhook do Sorank, contrato versão 2: publica e atualiza artigos de /blog e aplica correções de auditoria em qualquer página pública.
 *  - só responde 2xx depois de abrir a página pública e ver a mudança no HTML;
 *  - Idempotency-Key aplicada devolve a mesma resposta; em processamento, 409; falha não é guardada;
 *  - correção que a página não consegue mostrar é desfeita na hora e recusada com 404.
 */
const VERSAO = 2;
const CAPACIDADES = ["article.published", "article.updated", "article.audit_fix"] as const;
/** O contrato pede 5 MB; a folga cobre o envelope. */
const CORPO_MAX = 6 * 1024 * 1024;
const LEITURA_MS = 8_000;
/** O Sorank espera 30 s: a página fixa tem este tempo para sair do cache. */
const ESPERA_PAGINA_MS = 14_000;
const TENTATIVAS = 3;

class Recusa extends Error {
  constructor(readonly status: number, mensagem: string) { super(mensagem); }
}
type Objeto = Record<string, unknown>;
interface Resposta { status: number; corpo: Objeto; alvo: string }

const responder = (status: number, corpo: Objeto) => Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
const objeto = (v: unknown): Objeto | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Objeto) : null);
const texto = (v: unknown): string => (typeof v === "string" ? v.replaceAll("\0", "").trim() : "");
const linha = (v: unknown): string => texto(v).replace(/\s+/g, " ");
const urlDeImagem = (v: unknown): string | null => {
  const s = texto(v);
  try { return new URL(s).protocol === "https:" ? s : null; } catch { return null; }
};
const idioma = (v: string): string => {
  try { return Intl.getCanonicalLocales(v)[0] ?? "pt-BR"; } catch { return "pt-BR"; }
};
const emSlug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 120).replace(/^-+|-+$/g, "");

/** Segredo exato, em tempo constante. Sem segredo no servidor a rota recusa tudo. */
export function autorizado(req: Request): boolean {
  const segredo = process.env.SORANK_WEBHOOK_SECRET ?? "";
  const h = (s: string) => createHash("sha256").update(s, "utf8").digest();
  return timingSafeEqual(h(req.headers.get("authorization") ?? ""), h(`Bearer ${segredo}`)) && segredo.length >= 32;
}

// ---------------------------------------------------------------- página pública

/** Em produção, o domínio público, como o Sorank vê. Fora dela, o próprio servidor que recebeu o pedido. */
const origemPublica = (req: Request) => (process.env.VERCEL_ENV === "production" ? siteOrigin() : new URL(req.url).origin);

async function abrir(origem: string, caminho: string): Promise<{ status: number; pagina: PaginaLida }> {
  try {
    const r = await fetch(`${origem}${caminho}`, { cache: "no-store", redirect: "manual", headers: { Accept: "text/html", "User-Agent": "Revela-Conferencia/1.0" }, signal: AbortSignal.timeout(LEITURA_MS) });
    return { status: r.status, pagina: lerPagina(r.ok ? await r.text() : "") };
  } catch { throw new Recusa(503, "The page could not be read right now. Try again."); }
}

/** As páginas fixas ficam em cache. A renovação roda noutra chamada porque o Next só a aplica quando a rota termina. */
async function renovar(origem: string, caminho: string): Promise<void> {
  const r = await fetch(`${origem}/api/sorank/atualizar`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(LEITURA_MS), body: JSON.stringify({ caminho }),
    headers: { Authorization: `Bearer ${process.env.SORANK_WEBHOOK_SECRET}`, "Content-Type": "application/json" },
  }).catch(() => null);
  if (!r?.ok) throw new Recusa(503, "The page could not be refreshed. Try again.");
}

// ---------------------------------------------------------------- artigos

type Dados = Pick<Artigo, "title" | "meta_description" | "content_html" | "featured_image_url" | "featured_image_alt" | "language" | "business_name">;

function lerArtigoRecebido(p: Objeto): { id: string; slug: string; dados: Dados } {
  const a = objeto(p.article);
  if (!a) throw new Recusa(400, "Missing article.");
  const id = typeof a.id === "number" ? String(a.id) : texto(a.id);
  const title = linha(a.title);
  const content_html = limparHtml(texto(a.content), { site: siteOrigin() });
  if (!id || id.length > 200) throw new Recusa(400, "Missing article.id.");
  if (!title) throw new Recusa(400, "Missing article.title.");
  if (!textoDe(content_html)) throw new Recusa(400, "Missing article.content.");
  const foto = objeto(a.featured_image);
  const featured_image_url = urlDeImagem(foto?.url);
  return {
    id, slug: emSlug(texto(a.slug)) || emSlug(title) || "artigo",
    dados: {
      title, content_html, meta_description: linha(a.meta_description), featured_image_url,
      featured_image_alt: featured_image_url ? linha(foto?.alt) || title : null,
      language: idioma(texto(a.language)), business_name: linha(objeto(p.business)?.name) || "Revela",
    },
  };
}

/** Data do pedido, nunca no futuro. */
function dataDoPedido(p: Objeto): string {
  const d = new Date(texto(p.timestamp)), agora = new Date();
  return (Number.isNaN(d.getTime()) || d > agora ? agora : d).toISOString();
}

/**
 * Edição que chega depois de uma correção: o campo que o Sorank mudou agora vale; a correção dos outros continua. Sem isto, um texto
 * novo ficaria escondido atrás de uma reescrita antiga.
 */
function correcoesQueFicam(antes: Artigo, novo: Dados): Correcoes {
  const fica: Correcoes = { ...antes.correcoes };
  const mudou = (k: keyof Dados) => novo[k] !== antes[k];
  if (mudou("title")) { delete fica.title; delete fica.h1; }
  if (mudou("meta_description")) delete fica.meta_description;
  if (mudou("content_html")) delete fica.content;
  if (mudou("title") || mudou("meta_description") || mudou("featured_image_url")) delete fica.json_ld;
  if (mudou("featured_image_url") && fica.images) fica.images = fica.images.filter((r) => !r.hero);
  return fica;
}

async function gravarArtigo(p: Objeto, evento: string, revisao: number): Promise<{ artigo: Artigo; criado: boolean }> {
  const { id, slug, dados } = lerArtigoRecebido(p);
  for (let i = 0; i < TENTATIVAS; i += 1) {
    const antes = await escrever<Artigo | null>("ler_artigo", { id });
    if (!antes) {
      if (evento === "article.updated") throw new Recusa(404, "Unknown article.");
      const artigo = await escrever<Artigo | null>("criar_artigo", { artigo: { sorank_article_id: id, slug, ...dados, revision: revisao, published_at: dataDoPedido(p) } });
      if (artigo) return { artigo, criado: true };
      continue;
    }
    if (revisao < antes.revision) return { artigo: antes, criado: false }; // mais velha que a do ar: não aplica
    const mudou = (Object.keys(dados) as (keyof Dados)[]).some((k) => dados[k] !== antes[k]);
    const agora = new Date().toISOString();
    const artigo = await escrever<Artigo | null>("trocar_artigo", {
      artigo: { ...antes, ...dados, revision: revisao, ...(mudou ? { correcoes: correcoesQueFicam(antes, dados), updated_at: agora > new Date(antes.published_at).toISOString() ? agora : antes.published_at } : {}) },
    });
    if (artigo) return { artigo, criado: false };
  }
  throw new Recusa(503, "Another change is in progress. Try again.");
}

async function aplicarArtigo(req: Request, p: Objeto, evento: string, revisao: number): Promise<Resposta> {
  const { artigo, criado } = await gravarArtigo(p, evento, revisao);
  const url = urlDoArtigo(artigo.slug), v = verArtigo(artigo);
  const { status, pagina } = await abrir(origemPublica(req), `/blog/${artigo.slug}`);
  if (status !== 200 || pagina.canonical !== url || pagina.noindex || !pagina.h1.includes(linha(v.h1)) || !pagina.corpos.includes(v.marca)) {
    // o artigo está gravado; repetir o pedido confere de novo, sem duplicar
    throw new Recusa(503, "The article was saved but is not live yet. Try again.");
  }
  return { alvo: artigo.sorank_article_id, status: criado ? 201 : 200, corpo: { sorank_webhook_version: VERSAO, status: evento === "article.updated" ? "updated" : "published", article_url: url } };
}

// ---------------------------------------------------------------- correções de auditoria

function lerMudancas(p: Objeto): Correcoes {
  const c = objeto(p.changes);
  if (!c) throw new Recusa(400, "Missing changes.");
  const v: Correcoes = {};
  for (const k of ["title", "h1", "meta_description"] as const) {
    if (c[k] === undefined || c[k] === null) continue;
    const s = linha(c[k]);
    if (!s) throw new Recusa(400, `Empty changes.${k}.`);
    v[k] = s;
  }
  if (c.content !== undefined && c.content !== null) {
    v.content = limparHtml(texto(c.content), { site: siteOrigin() });
    if (!textoDe(v.content)) throw new Recusa(400, "Empty changes.content.");
  }
  if (Array.isArray(c.images)) {
    const regras = c.images.flatMap((bruta): RegraImagem[] => {
      const i = objeto(bruta);
      if (!i) return [];
      const new_src = texto(i.new_src) ? urlDeImagem(i.new_src) : undefined;
      if (new_src === null) throw new Recusa(400, "Invalid changes.images[].new_src.");
      const r: RegraImagem = { src: texto(i.src), ...(new_src ? { new_src } : {}), ...(typeof i.alt === "string" ? { alt: linha(i.alt) } : {}), ...(i.placement === "hero" ? { hero: true } : {}) };
      return (r.src || r.hero) && (r.new_src || r.alt !== undefined) ? [r] : [];
    });
    if (regras.length) v.images = regras;
  }
  if (c.json_ld !== undefined) {
    if (c.json_ld !== null && typeof c.json_ld !== "object") throw new Recusa(400, "Invalid changes.json_ld.");
    v.json_ld = c.json_ld;
  }
  if (!Object.keys(v).length) throw new Recusa(400, "No supported change.");
  return v;
}

/** Pela URL ou, sem ela, pelo slug (de um artigo ou de uma página fixa). */
function caminhoDoPedido(p: Objeto): string | null {
  const page = objeto(p.page), url = texto(page?.url);
  if (url) return caminhoDaUrl(url, siteOrigin());
  const slug = texto(page?.slug).replace(/^\/+|\/+$/g, "");
  if (!slug) return null;
  return (PAGINAS as readonly string[]).includes(`/${slug}`) || slug.startsWith("blog/") ? `/${slug}` : `/blog/${slug}`;
}

/** JSON com as chaves em ordem: o banco (jsonb) não guarda a ordem recebida. */
const canonico = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) => (objeto(x) ? Object.fromEntries(Object.entries(x as Objeto).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

/** O que foi pedido e não apareceu no HTML público; vazio = está no ar. */
function faltaNoAr(pedido: Correcoes, artigo: Artigo | null, lida: PaginaLida): string[] {
  const falta: string[] = [], site = siteOrigin();
  if (pedido.title !== undefined && lida.title !== pedido.title) falta.push("title");
  if (pedido.h1 !== undefined && !lida.h1.includes(pedido.h1)) falta.push("h1");
  if (pedido.meta_description !== undefined && lida.meta_description !== pedido.meta_description) falta.push("meta_description");
  if (pedido.content !== undefined && !(artigo && lida.corpos.includes(verArtigo(artigo).marca))) falta.push("content");
  if (pedido.json_ld !== undefined) {
    // num artigo as datas do bloco são sempre as da página
    const esperado = artigo ? verArtigo(artigo).jsonLd : pedido.json_ld;
    if (canonico(lida.json_ld) !== canonico(esperado ? [esperado] : [])) falta.push("json_ld");
  }
  const end = (s: string) => enderecoDaImagem(s, site);
  for (const r of pedido.images ?? []) {
    const alvo = r.new_src ?? r.src;
    const certa = lida.images.some((i) => (!alvo || end(i.src) === end(alvo)) && (r.alt === undefined || linha(i.alt) === r.alt));
    // numa reescrita, a imagem antiga pode ter saído junto com o texto antigo
    const saiu = pedido.content !== undefined && !r.hero && !lida.images.some((i) => end(i.src) === end(r.src));
    if (!certa && !saiu) falta.push("images");
  }
  return [...new Set(falta)];
}

/** Confere no ar. A página fixa sai do cache em instantes: espera por ela antes de dizer que falta. */
async function conferir(origem: string, caminho: string, pedido: Correcoes, artigo: Artigo | null): Promise<string[]> {
  const fim = Date.now() + (artigo ? 0 : ESPERA_PAGINA_MS);
  for (;;) {
    const { status, pagina } = await abrir(origem, caminho);
    if (status !== 200) throw new Recusa(503, "The page is temporarily unavailable. Try again.");
    const falta = faltaNoAr(pedido, artigo, pagina);
    if (!falta.length || Date.now() >= fim) return falta;
    await new Promise((r) => setTimeout(r, 700));
  }
}

type Linha = { correcoes: Correcoes; versao: number };

async function aplicarCorrecao(req: Request, p: Objeto): Promise<Resposta> {
  const pedido = lerMudancas(p), caminho = caminhoDoPedido(p), origem = origemPublica(req);
  const slug = /^\/blog\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(caminho ?? "")?.[1];
  const fixa = PAGINAS.find((x) => x === caminho);
  if (!caminho || (!slug && !fixa)) throw new Recusa(404, "Unknown page.");
  if (fixa && pedido.content !== undefined) throw new Recusa(404, "The body of this page is part of the product and cannot be replaced.");
  if (fixa && pedido.images?.some((r) => !r.src)) throw new Recusa(404, "This page has no featured image.");

  let feito: { registro: number; linha: Linha } | null = null, artigo: Artigo | null = null;
  for (let i = 0; i < TENTATIVAS && !feito; i += 1) {
    if (slug) {
      artigo = await escrever<Artigo | null>("ler_artigo_por_slug", { slug });
      if (!artigo) throw new Recusa(404, "Unknown page.");
    }
    const antes: Linha = artigo ?? (await escrever<Linha | null>("ler_pagina", { caminho })) ?? { correcoes: {}, versao: 0 };
    const correcoes = somarCorrecoes(antes.correcoes, pedido);
    if (canonico(correcoes) === canonico(antes.correcoes)) break; // já aplicada: só confere
    feito = await escrever("corrigir", { tipo: artigo ? "artigo" : "pagina", alvo: artigo?.sorank_article_id ?? caminho, versao: antes.versao, correcoes, mudancas: pedido });
    if (feito && artigo) artigo = feito.linha as Artigo;
    if (!feito && i === TENTATIVAS - 1) throw new Recusa(503, "Another change is in progress. Try again.");
  }

  const descartar = async () => {
    if (!feito) return;
    await escrever("descartar", { id: feito.registro });
    if (fixa) await renovar(origem, caminho).catch(() => undefined);
  };
  let falta: string[];
  try {
    if (fixa) await renovar(origem, caminho);
    falta = await conferir(origem, caminho, pedido, artigo);
  } catch (e) {
    await descartar();
    throw e;
  }
  if (falta.length) {
    await descartar();
    throw new Recusa(404, `This page cannot show the change: ${falta.join(", ")}.`);
  }
  return { alvo: artigo?.sorank_article_id ?? caminho, status: 200, corpo: { sorank_webhook_version: VERSAO, status: "updated" } };
}

// ---------------------------------------------------------------- entrada

async function lerCorpo(req: Request): Promise<Objeto> {
  if (!/^application\/json\b/i.test(req.headers.get("content-type") ?? "")) throw new Recusa(400, "Only JSON is accepted.");
  if (Number(req.headers.get("content-length") ?? 0) > CORPO_MAX) throw new Recusa(413, "Body too large.");
  const bruto = await req.text();
  if (Buffer.byteLength(bruto) > CORPO_MAX) throw new Recusa(413, "Body too large.");
  let v: unknown;
  try { v = JSON.parse(bruto); } catch { throw new Recusa(400, "Invalid JSON."); }
  const o = objeto(v);
  if (!o) throw new Recusa(400, "Invalid JSON.");
  return o;
}

function falhou(e: unknown): Response {
  if (e instanceof Recusa) return responder(e.status, { error: e.message });
  console.error("[blog] falha no webhook:", e instanceof Error ? e.message.slice(0, 200) : "erro");
  return responder(503, { error: "Temporary failure. Try again." });
}

export async function receberWebhook(req: Request): Promise<Response> {
  if (!autorizado(req)) return responder(401, { error: "Unauthorized" });
  let reserva: string | null = null;
  try {
    const p = await lerCorpo(req), evento = p.event;
    if (evento !== "webhook.test" && !CAPACIDADES.includes(evento as never)) throw new Recusa(400, "Unknown event.");
    const indexnow = objeto(p.indexnow)?.key;
    if (typeof indexnow === "string" && /^[A-Za-z0-9-]{8,128}$/.test(indexnow)) await escrever("indexnow", { valor: indexnow });
    if (evento === "webhook.test") return responder(200, { sorank_webhook_version: VERSAO, capabilities: [...CAPACIDADES] });

    const chave = texto(req.headers.get("idempotency-key")).slice(0, 300) || null;
    if (chave) {
      const r = await escrever<{ estado: "nova" | "pronta" | "ocupada"; status?: number; resposta?: Objeto }>("reservar", { chave, evento });
      if (r.estado === "pronta") return responder(r.status!, r.resposta!);
      if (r.estado === "ocupada") throw new Recusa(409, "This request is already being processed.");
      reserva = chave;
    }
    const revisao = Math.min(2_147_483_647, Math.max(0, Math.trunc(Number(req.headers.get("x-sorank-article-revision") ?? 0)) || 0));
    const { status, corpo, alvo } = evento === "article.audit_fix" ? await aplicarCorrecao(req, p) : await aplicarArtigo(req, p, evento as string, revisao);
    if (chave) await escrever("concluir", { chave, status, resposta: corpo, alvo });
    return responder(status, corpo);
  } catch (e) {
    if (reserva) await escrever("soltar", { chave: reserva }).catch(() => undefined);
    return falhou(e);
  }
}

// ---------------------------------------------------------------- gestão (mesmo segredo; não faz parte do contrato)

/** Artigos, páginas corrigidas e histórico de correções. */
export async function listarGestao(req: Request): Promise<Response> {
  if (!autorizado(req)) return responder(401, { error: "Unauthorized" });
  try { return responder(200, await escrever<Objeto>("listar", {})); } catch (e) { return falhou(e); }
}

/** `{ acao: "excluir_artigo", id }` tira um artigo do blog; `{ acao: "desfazer", id }` volta a página ao que era antes da correção. */
export async function executarGestao(req: Request): Promise<Response> {
  if (!autorizado(req)) return responder(401, { error: "Unauthorized" });
  try {
    const p = await lerCorpo(req);
    if (p.acao === "excluir_artigo") {
      const slug = await escrever<string | null>("excluir_artigo", { id: texto(p.id) });
      return slug ? responder(200, { excluido: slug }) : responder(404, { error: "Unknown article." });
    }
    if (p.acao === "desfazer" && Number.isSafeInteger(p.id)) {
      const r = await escrever<{ tipo: string; alvo: string } | null>("desfazer", { id: p.id });
      if (!r) return responder(404, { error: "Unknown fix." });
      if (r.tipo === "pagina") await renovar(origemPublica(req), r.alvo);
      return responder(200, { desfeito: r.alvo });
    }
    return responder(400, { error: "Unknown action." });
  } catch (e) { return falhou(e); }
}

/** Caminho a renovar, pedido pelo próprio servidor. */
export async function caminhoParaRenovar(req: Request): Promise<string | null> {
  if (!autorizado(req)) return null;
  const caminho = objeto(await req.json().catch(() => null))?.caminho;
  return PAGINAS.find((x) => x === caminho) ?? null;
}
