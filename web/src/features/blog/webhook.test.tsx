// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server.edge";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { lerPagina } from "./html";

/** Webhook do Sorank com a migração de verdade num Postgres em memória e as páginas de verdade; só o HTTP entre eles é trocado. */
vi.mock("next/font/local", () => ({ default: () => ({ variable: "" }) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NAO_ENCONTRADA"); }, usePathname: () => "/", useRouter: () => ({}), useSearchParams: () => new URLSearchParams() }));
const cache = vi.hoisted(() => ({ paths: [] as string[] }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => cache.paths.push(p), revalidateTag: () => undefined }));

const { POST } = await import("@/app/api/sorank/webhook/route");
const gestao = await import("@/app/api/sorank/gestao/route");
const atualizar = await import("@/app/api/sorank/atualizar/route");
const indexnow = await import("@/app/api/sorank/indexnow/[chave]/route");
const artigoPagina = await import("@/app/blog/[slug]/page");
const { default: sitemap } = await import("@/app/sitemap");
const PAGINAS: Record<string, { default: () => ReactNode | Promise<ReactNode>; generateMetadata: () => Promise<Metadata> }> = {
  "/precos": await import("@/app/precos/page"), "/ajuda": await import("@/app/ajuda/page"), "/blog": await import("@/app/blog/page"), "/termos": await import("@/app/termos/page"),
};

const SEGREDO = "segredo-de-teste-com-mais-de-32-caracteres";
const SITE = "https://fotosdocasamento.online";
const BANCO = "https://banco.test";
let pg: PGlite;
let foraDoAr = false;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

async function rpc(nome: string, corpo: string): Promise<Response> {
  const args = Object.entries(JSON.parse(corpo) as Record<string, unknown>);
  const lista = args.map(([k], i) => `${k} => $${i + 1}${k === "p" ? "::jsonb" : "::text"}`).join(", ");
  try {
    const r = await pg.transaction(async (tx) => {
      await tx.exec("set local role anon");
      return tx.query<{ r: unknown }>(`select public.${nome}(${lista}) as r`, args.map(([k, v]) => (k === "p" ? JSON.stringify(v) : v)));
    });
    return Response.json(r.rows[0].r);
  } catch (e) { return Response.json({ message: String(e) }, { status: 400 }); }
}

async function desenhar(caminho: string): Promise<Response> {
  if (foraDoAr) return new Response("", { status: 503 });
  let m: Metadata, corpo: ReactNode;
  try {
    const slug = /^\/blog\/(.+)$/.exec(caminho)?.[1];
    const props = { params: Promise.resolve({ slug: slug! }) };
    m = slug ? await artigoPagina.generateMetadata(props) : await PAGINAS[caminho].generateMetadata();
    corpo = slug ? await artigoPagina.default(props) : await PAGINAS[caminho].default();
  } catch (e) {
    if (String(e).includes("NAO_ENCONTRADA")) return new Response("", { status: 404 });
    throw e;
  }
  const canonico = new URL(String(m.alternates!.canonical), SITE).href;
  const html = await new Response(await renderToReadableStream(<div><header>TOPO</header>{corpo}<footer>RODAPE</footer></div>)).text();
  return new Response(`<html lang="pt-BR"><head><title>${esc((m.title as { absolute: string }).absolute)}</title><meta name="description" content="${esc(m.description!)}"><link rel="canonical" href="${canonico}"></head><body>${html}</body></html>`, { headers: { "Content-Type": "text/html" } });
}

const ver = async (caminho: string) => { const html = await (await desenhar(caminho)).text(); return { html, ...lerPagina(html) }; };
const req = (caminho: string, corpo: unknown, cab: Record<string, string> = {}) => new Request(`https://teste.local${caminho}`, {
  method: "POST", body: typeof corpo === "string" ? corpo : JSON.stringify(corpo), headers: { authorization: `Bearer ${SEGREDO}`, "content-type": "application/json", ...cab },
});
const pedir = (corpo: unknown, cab?: Record<string, string>) => POST(req("/api/sorank/webhook", corpo, cab));
const gerir = (corpo: unknown) => gestao.POST(req("/api/sorank/gestao", corpo));
const artigo = (o: object = {}) => ({
  id: "a1", slug: "fotos-dos-convidados", title: "Fotos dos convidados", meta_description: "Como reunir as fotos.", language: "pt",
  content: '<h2>Comece aqui</h2><p>Texto do artigo.</p><img src="https://img.example/meio.png" alt="Meio">',
  featured_image: { url: "https://img.example/capa.png", alt: "Capa", placement: "hero" }, images: [], homepage_screenshot: null, ...o,
});
const agora = () => new Date().toISOString();
const evento = (event: string, a: object = artigo()) => ({ event, delivery_id: "d", timestamp: agora(), business: { name: "Revela", website: SITE }, article: a });
const auditoria = (changes: object, page: object = { url: `${SITE}/blog/fotos-dos-convidados` }) => ({ event: "article.audit_fix", timestamp: agora(), page, changes });
const linhas = async () => (await pg.query<Record<string, unknown>>("select * from public.blog_artigos order by slug")).rows;
/** Joga a publicação para o passado, para as datas de publicação e atualização não caírem no mesmo instante. */
const ONTEM = "2026-01-02T10:00:00.000Z";
const envelhecer = () => pg.exec(`update public.blog_artigos set published_at = '${ONTEM}', updated_at = '${ONTEM}'`);
const CAMINHO = "/blog/fotos-dos-convidados";

beforeAll(async () => {
  pg = new PGlite();
  await pg.exec("create role anon; create role authenticated; create role service_role;");
  await pg.exec(readFileSync(join(__dirname, "../../../../supabase/migrations/20261225000100_blog_sorank.sql"), "utf8"));
  vi.stubGlobal("fetch", async (entrada: string | URL, init?: RequestInit) => {
    const u = new URL(entrada);
    if (u.origin === BANCO) return u.pathname.startsWith("/rest/v1/rpc/blog_") ? rpc(u.pathname.split("/").pop()!, String(init!.body)) : new Response("", { status: 404 });
    if (u.pathname === "/api/sorank/atualizar") return atualizar.POST(new Request(u, init));
    return desenhar(u.pathname);
  });
});
afterAll(async () => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); await pg.close(); });
beforeEach(async () => {
  vi.stubEnv("SORANK_WEBHOOK_SECRET", SEGREDO);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", BANCO);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "pk");
  foraDoAr = false; cache.paths = [];
  await pg.exec(`truncate public.blog_artigos, public.blog_paginas, public.blog_correcoes, public.blog_entregas, public.blog_estado;
    insert into public.blog_estado (chave, valor) values ('segredo_sha256', encode(sha256('${SEGREDO}'::bytea), 'hex'));`);
});

describe("entrada", () => {
  it("segredo errado, ausente ou não configurado: 401, sem gravar nem repetir o segredo", async () => {
    for (const a of ["Bearer errado", "", SEGREDO, `bearer ${SEGREDO}`, `Bearer ${SEGREDO}x`]) {
      const r = await pedir(evento("article.published"), { authorization: a });
      expect(r.status, a).toBe(401);
      expect(await r.text()).not.toContain(SEGREDO);
    }
    const sem = req("/api/sorank/webhook", evento("webhook.test")); sem.headers.delete("authorization");
    expect((await POST(sem)).status).toBe(401);
    vi.stubEnv("SORANK_WEBHOOK_SECRET", "");
    expect((await pedir(evento("webhook.test"), { authorization: "Bearer " })).status).toBe(401);
    expect(await linhas()).toEqual([]);
  });
  it("o banco também recusa quem chama a gravação sem o segredo, e as tabelas ficam fechadas", async () => {
    expect((await rpc("blog_escrever", JSON.stringify({ p_segredo: "x", p_acao: "listar", p: {} }))).status).toBe(400);
    await expect(pg.transaction(async (tx) => { await tx.exec("set local role anon"); await tx.query("select * from public.blog_estado"); })).rejects.toThrow(/permission denied/);
  });
  it("webhook.test: resposta exata e nenhum artigo nem página", async () => {
    const r = await pedir(evento("webhook.test"));
    expect([r.status, r.headers.get("cache-control")]).toEqual([200, "no-store"]);
    expect(await r.json()).toEqual({ sorank_webhook_version: 2, capabilities: ["article.published", "article.updated", "article.audit_fix"] });
    expect(await linhas()).toEqual([]);
    expect((await pg.query("select * from public.blog_paginas")).rows).toEqual([]);
  });
  it("evento desconhecido, corpo que não é JSON e artigo incompleto: 400", async () => {
    expect((await pedir(evento("article.deleted"))).status).toBe(400);
    expect((await pedir("não é json")).status).toBe(400);
    expect((await pedir(evento("webhook.test"), { "content-type": "text/plain" })).status).toBe(400);
    for (const falta of [{ id: "" }, { title: " " }, { content: "<script>x()</script>" }]) expect((await pedir(evento("article.published", artigo(falta)))).status).toBe(400);
    expect(await linhas()).toEqual([]);
  });
  it("chave do IndexNow: só a última recebida é servida", async () => {
    const pede = async (c: string) => { const r = await indexnow.GET(new Request("https://x/"), { params: Promise.resolve({ chave: c }) }); return [r.status, r.headers.get("content-type"), await r.text()]; };
    for (const key of ["chave-antiga-1", "chave-nova-22", "../x"]) await pedir({ ...evento("webhook.test"), indexnow: { key } });
    expect(await pede("chave-nova-22")).toEqual([200, "text/plain; charset=utf-8", "chave-nova-22"]);
    const antiga = await pede("chave-antiga-1");
    expect(antiga[0]).toBe(404);
    expect(antiga[2]).not.toMatch(/chave/);
  });
});

describe("artigos", () => {
  it("published cria a página completa, devolve o endereço e entra no sitemap", async () => {
    const r = await pedir(evento("article.published"));
    expect([r.status, await r.json()]).toEqual([201, { sorank_webhook_version: 2, status: "published", article_url: SITE + CAMINHO }]);
    const p = await ver(CAMINHO);
    expect(p).toMatchObject({ title: "Fotos dos convidados", h1: ["Fotos dos convidados"], meta_description: "Como reunir as fotos.", canonical: SITE + CAMINHO, noindex: false });
    expect(p.images.map((i) => [i.src, i.alt])).toEqual([["https://img.example/capa.png", "Capa"], ["https://img.example/meio.png", "Meio"]]);
    const publicado = new Date((await linhas())[0].published_at as string).toISOString();
    expect(p.json_ld).toMatchObject([{ "@type": "BlogPosting", headline: "Fotos dos convidados", image: ["https://img.example/capa.png"], datePublished: publicado, dateModified: publicado, inLanguage: "pt", mainEntityOfPage: { "@id": SITE + CAMINHO }, author: { "@type": "Organization", name: "Revela" } }]);
    expect(p.html).toContain("Publicado em");
    expect(p.html).not.toContain("Atualizado em");
    expect(await sitemap()).toContainEqual(expect.objectContaining({ url: SITE + CAMINHO, lastModified: publicado }));
    expect((await ver("/blog")).html).toContain(`href="${CAMINHO}"`);
  });
  it("published de novo com o mesmo id: não duplica, mantém endereço e data de publicação", async () => {
    await pedir(evento("article.published")); await envelhecer();
    const r = await pedir(evento("article.published", artigo({ title: "Título novo", slug: "outro-slug" })));
    expect([r.status, ((await r.json()) as { article_url: string }).article_url]).toEqual([200, SITE + CAMINHO]);
    expect(await linhas()).toMatchObject([{ title: "Título novo", slug: "fotos-dos-convidados", published_at: new Date(ONTEM) }]);
  });
  it("slug já usado por outro artigo ganha sufixo", async () => {
    await pedir(evento("article.published"));
    expect(((await (await pedir(evento("article.published", artigo({ id: "a2" })))).json()) as { article_url: string }).article_url).toBe(`${SITE}${CAMINHO}-2`);
  });
  it("updated troca o conteúdo, mantém endereço e publicação e move a atualização, também no sitemap e no JSON-LD", async () => {
    await pedir(evento("article.published")); await envelhecer();
    const novo = artigo({ content: "<p>Texto novo.</p>", slug: "ignorado" });
    const r = await pedir(evento("article.updated", novo));
    expect([r.status, await r.json()]).toEqual([200, { sorank_webhook_version: 2, status: "updated", article_url: SITE + CAMINHO }]);
    const p = await ver(CAMINHO), atualizado = new Date((await linhas())[0].updated_at as string).toISOString();
    expect(p.html).toContain("Texto novo.");
    expect(p.html).not.toContain("Texto do artigo.");
    expect(p.html).toContain("Atualizado em");
    expect(atualizado > ONTEM).toBe(true);
    expect(p.json_ld).toMatchObject([{ datePublished: ONTEM, dateModified: atualizado }]);
    expect(await sitemap()).toContainEqual(expect.objectContaining({ url: SITE + CAMINHO, lastModified: atualizado }));
    // reenvio sem mudança real não mexe na data
    await envelhecer(); await pedir(evento("article.updated", novo));
    expect((await linhas())[0].updated_at).toEqual(new Date(ONTEM));
  });
  it("updated de artigo desconhecido: 404 e nada criado", async () => {
    expect((await pedir(evento("article.updated"))).status).toBe(404);
    expect(await linhas()).toEqual([]);
  });
  it("featured_image nula é aceita", async () => {
    expect((await pedir(evento("article.published", artigo({ featured_image: null })))).status).toBe(201);
    expect((await ver(CAMINHO)).images).toHaveLength(1);
  });
  it("o corpo chega limpo: sem script, evento, iframe nem segundo H1", async () => {
    await pedir(evento("article.published", artigo({ content: '<h1>Outro H1</h1><p onclick="x()">Oi</p><script>x()</script><iframe src="https://x.example"></iframe><a href="javascript:x()">link</a>' })));
    const p = await ver(CAMINHO);
    expect(p.h1).toEqual(["Fotos dos convidados"]);
    expect(p.html).not.toMatch(/onclick|<iframe|javascript:|x\(\)/);
  });
});

describe("repetição e ordem", () => {
  it("a mesma chave não é aplicada duas vezes nem mexe na data", async () => {
    const k = { "idempotency-key": "k1" };
    await pedir(evento("article.published"));
    const a = await pedir(evento("article.updated", artigo({ title: "Um" })), k), antes = await linhas();
    const b = await pedir(evento("article.updated", artigo({ title: "Dois" })), k);
    expect([b.status, await b.json()]).toEqual([a.status, await a.json()]);
    expect(await linhas()).toEqual(antes);
  });
  it("depois de uma falha a mesma chave é processada de novo; em processamento, 409", async () => {
    const k = { "idempotency-key": "k2" };
    foraDoAr = true;
    expect((await pedir(evento("article.published"), k)).status).toBe(503);
    foraDoAr = false;
    expect((await pedir(evento("article.published"), k)).status).toBe(200);
    expect(await linhas()).toHaveLength(1);
    await pg.exec("insert into public.blog_entregas (chave, evento, iniciada_em) values ('k3', 'x', now()), ('k4', 'x', now() - interval '5 minutes')");
    expect((await pedir(evento("article.published"), { "idempotency-key": "k3" })).status).toBe(409);
    expect((await pedir(evento("article.published"), { "idempotency-key": "k4" })).status).toBe(200);
  });
  it("revisão mais velha é ignorada com resposta de sucesso", async () => {
    await pedir(evento("article.published", artigo({ title: "Versão 5" })), { "x-sorank-article-revision": "5" });
    const r = await pedir(evento("article.updated", artigo({ title: "Versão 3" })), { "x-sorank-article-revision": "3" });
    expect([r.status, ((await r.json()) as { article_url: string }).article_url]).toEqual([200, SITE + CAMINHO]);
    expect((await linhas())[0]).toMatchObject({ title: "Versão 5", revision: 5 });
  });
});

describe("correção de auditoria num artigo", () => {
  beforeEach(async () => { await pedir(evento("article.published")); await envelhecer(); });
  it("troca título, descrição, imagens e dados estruturados, e move a atualização", async () => {
    const r = await pedir(auditoria({
      title: "Título de busca", meta_description: "Descrição nova.",
      images: [{ src: "https://img.example/meio.png", alt: "Alt novo" }, { src: "", new_src: "https://img.example/capa2.png", alt: "Capa nova", placement: "hero" }],
      json_ld: { "@context": "https://schema.org", "@type": "BlogPosting", headline: "LD novo", dateModified: "2020-01-01" },
    }, { url: "http://www.fotosdocasamento.online/blog/fotos-dos-convidados/?utm=1" }));
    expect([r.status, await r.json()]).toEqual([200, { sorank_webhook_version: 2, status: "updated" }]);
    const p = await ver(CAMINHO), l = (await linhas())[0];
    expect(p).toMatchObject({ title: "Título de busca", h1: ["Fotos dos convidados"], meta_description: "Descrição nova." });
    expect(p.images.map((i) => [i.src, i.alt])).toEqual([["https://img.example/capa2.png", "Capa nova"], ["https://img.example/meio.png", "Alt novo"]]);
    expect(p.json_ld).toEqual([{ "@context": "https://schema.org", "@type": "BlogPosting", headline: "LD novo", datePublished: ONTEM, dateModified: new Date(l.updated_at as string).toISOString() }]);
    expect(l.published_at).toEqual(new Date(ONTEM));
    expect(l.updated_at).not.toEqual(new Date(ONTEM));
  });
  it("aplica só os campos presentes; json_ld nulo tira o bloco", async () => {
    const antes = await ver(CAMINHO);
    await pedir(auditoria({ h1: "H1 novo" }));
    let p = await ver(CAMINHO);
    expect(p.h1).toEqual(["H1 novo"]);
    expect([p.title, p.meta_description, p.images, p.corpos]).toEqual([antes.title, antes.meta_description, antes.images, antes.corpos]);
    await pedir(auditoria({ json_ld: null }));
    p = await ver(CAMINHO);
    expect([p.json_ld, p.h1]).toEqual([[], ["H1 novo"]]);
  });
  it("content troca só o corpo: topo, fim e rodapé iguais", async () => {
    const fora = (h: string) => h.replace(/<div class="blog-corpo"[\s\S]*?<\/div>/, "").replace(/<p class="blog-datas">[\s\S]*?<\/p>/, "").replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "");
    const antes = await ver(CAMINHO);
    expect((await pedir(auditoria({ content: "<p>Corpo reescrito.</p><script>x()</script>" }))).status).toBe(200);
    const p = await ver(CAMINHO);
    expect(p.html).toContain("Corpo reescrito.");
    expect(p.html).not.toContain("Texto do artigo.");
    expect(fora(p.html)).toBe(fora(antes.html));
  });
  it("a correção resiste a uma edição posterior, menos no campo que a edição mudou", async () => {
    await pedir(auditoria({ title: "Título corrigido", meta_description: "Descrição corrigida." }));
    await pedir(evento("article.updated", artigo({ meta_description: "Descrição da edição." })));
    expect(await ver(CAMINHO)).toMatchObject({ title: "Título corrigido", meta_description: "Descrição da edição." });
  });
  it("a mesma chave não aplica duas vezes; e dá para desfazer", async () => {
    const k = { "idempotency-key": "f1" };
    await pedir(auditoria({ title: "Um" }), k);
    const antes = await linhas();
    expect((await pedir(auditoria({ title: "Dois" }), k)).status).toBe(200);
    expect(await linhas()).toEqual(antes);
    const lista = (await (await gestao.GET(new Request("https://x/", { headers: { authorization: `Bearer ${SEGREDO}` } }))).json()) as { correcoes: { id: number; anterior: object }[] };
    expect(lista.correcoes).toMatchObject([{ anterior: {} }]);
    expect((await gerir({ acao: "desfazer", id: lista.correcoes[0].id })).status).toBe(200);
    expect((await ver(CAMINHO)).title).toBe("Fotos dos convidados");
  });
  it("artigo com data futura fica na fila: fora da página, da lista e do sitemap até a hora", async () => {
    await pedir(evento("article.published"));
    await pedir(evento("article.published", artigo({ id: "a2", slug: "na-fila", title: "Na fila" })), { "idempotency-key": "k2" });
    await pg.exec("update public.blog_artigos set published_at = now() + interval '1 day', updated_at = now() + interval '1 day' where slug = 'na-fila'");
    expect((await desenhar("/blog/na-fila")).status).toBe(404);
    expect((await ver("/blog")).html).not.toContain("Na fila");
    expect((await ver(CAMINHO)).html).not.toContain("Na fila");
    expect((await sitemap()).map((e) => e.url)).not.toContain(`${SITE}/blog/na-fila`);
    await pg.exec("update public.blog_artigos set published_at = now(), updated_at = now() where slug = 'na-fila'");
    expect((await desenhar("/blog/na-fila")).status).toBe(200);
    expect((await ver(CAMINHO)).html).toContain('href="/blog/na-fila"');
  });

  it("excluir tira o artigo do ar, da lista e do sitemap", async () => {
    expect(await (await gerir({ acao: "excluir_artigo", id: "a1" })).json()).toEqual({ excluido: "fotos-dos-convidados" });
    expect((await desenhar(CAMINHO)).status).toBe(404);
    expect((await sitemap()).map((e) => e.url)).not.toContain(SITE + CAMINHO);
  });
});

describe("correção de auditoria numa página que o Sorank não publicou", () => {
  it("troca título, descrição, H1, texto da imagem e dados estruturados, e renova o cache", async () => {
    const antes = await ver("/precos");
    const imagem = antes.images[0].src;
    const ld = { "@context": "https://schema.org", "@type": "WebPage", name: "Preços" };
    const r = await pedir(auditoria({ title: "Preços novos", meta_description: "Outra descrição.", h1: "Quanto custa", images: [{ src: `${SITE}${imagem}`, alt: "Câmera de pelúcia" }], json_ld: ld }, { url: "https://www.fotosdocasamento.online/precos/" }));
    expect([r.status, await r.json()]).toEqual([200, { sorank_webhook_version: 2, status: "updated" }]);
    const p = await ver("/precos");
    expect(p).toMatchObject({ title: "Preços novos", meta_description: "Outra descrição.", h1: ["Quanto custa"], json_ld: [ld] });
    expect(p.images[0]).toEqual({ src: imagem, alt: "Câmera de pelúcia" });
    expect(cache.paths).toContain("/precos");
  });
  it("só os campos presentes mudam, e o resto da página fica igual", async () => {
    const antes = await ver("/ajuda");
    await pedir(auditoria({ title: "Só o título" }, { slug: "ajuda" }));
    const p = await ver("/ajuda");
    expect(p.title).toBe("Só o título");
    expect([p.meta_description, p.h1, p.images, p.json_ld]).toEqual([antes.meta_description, antes.h1, antes.images, antes.json_ld]);
  });
  it("reescrever o corpo de uma página fixa é recusado, sem aplicar nada", async () => {
    expect((await pedir(auditoria({ title: "X", content: "<p>Outro</p>" }, { url: `${SITE}/termos` }))).status).toBe(404);
    expect((await ver("/termos")).title).toBe("Termos de uso | Revela");
  });
  it("endereço desconhecido, de outro domínio ou de tela do app: 404 e nada criado", async () => {
    for (const url of [`${SITE}/blog/nao-existe`, `${SITE}/painel`, "https://outro.example/precos", `${SITE}/nada`]) expect((await pedir(auditoria({ title: "X" }, { url }))).status, url).toBe(404);
    expect([await linhas(), (await pg.query("select * from public.blog_paginas")).rows]).toEqual([[], []]);
  });
  it("mudança que a página não consegue mostrar é desfeita e recusada", { timeout: 30_000 }, async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true, advanceTimeDelta: 2000 });
    const r = await pedir(auditoria({ title: "Não fica", images: [{ src: "https://img.example/nao-esta-na-pagina.png", alt: "x" }] }, { url: `${SITE}/ajuda` }));
    vi.useRealTimers();
    expect(r.status).toBe(404);
    expect((await ver("/ajuda")).title).not.toBe("Não fica");
    expect((await pg.query("select * from public.blog_correcoes")).rows).toEqual([]);
  });
});
