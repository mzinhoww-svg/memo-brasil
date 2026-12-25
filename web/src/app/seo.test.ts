import { describe, expect, it, vi } from "vitest";
import nextConfig from "../../next.config";
import { siteOrigin } from "@/lib/site";
import { generateMetadata as home } from "./page";
import { generateMetadata as ajuda } from "./ajuda/page";
import { generateMetadata as precos } from "./precos/page";
import { generateMetadata as privacidade } from "./privacidade/page";
import { generateMetadata as termos } from "./termos/page";
import { GET as llms } from "./llms.txt/route";
import robots from "./robots";
import sitemap from "./sitemap";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "" }) }));

const PUBLICAS = { "/": await home(), "/precos": await precos(), "/ajuda": await ajuda(), "/privacidade": await privacidade(), "/termos": await termos() };

describe("SEO: robots, noindex e sitemap", () => {
  it("robots só bloqueia o que o robô não deve abrir", () => {
    const r = robots();
    const rules = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rules.allow).toBe("/");
    expect(rules.disallow).toEqual(["/api", "/auth", "/dev", "/entrar/link"]);
    expect(r.sitemap).toBe(`${siteOrigin()}/sitemap.xml`);
  });
  it("convites e telas do app respondem noindex e não estão bloqueados no robots (senão o Google não lê o noindex)", async () => {
    const regras = (await nextConfig.headers!()).filter((h) => h.headers.some((x) => x.key === "X-Robots-Tag" && x.value === "noindex")).map((h) => h.source);
    const rules = robots().rules;
    const bloqueadas = (Array.isArray(rules) ? rules[0] : rules).disallow as string[];
    for (const p of ["/e", "/c", "/painel", "/master", "/conta", "/eventos", "/criar", "/entrar", "/offline"]) {
      expect(regras).toContain(`${p}/:path*`);
      expect(bloqueadas).not.toContain(p);
    }
    for (const p of Object.keys(PUBLICAS)) expect(regras).not.toContain(`${p}/:path*`);
  });
  it("sitemap lista as páginas públicas no domínio canônico, home com prioridade máxima", async () => {
    const s = await sitemap();
    expect(s.map((e) => e.url)).toEqual(["/", "/precos", "/ajuda", "/privacidade", "/termos"].map((p) => `${siteOrigin()}${p === "/" ? "" : p}`));
    expect(s[0].priority).toBe(1);
  });
});

describe("SEO: metadados das páginas públicas", () => {
  it("cada página tem canônico e prévia apontando para ela mesma", () => {
    for (const [path, m] of Object.entries(PUBLICAS)) {
      expect(m.alternates?.canonical).toBe(path);
      expect(m.openGraph).toMatchObject({ url: path, description: m.description });
    }
  });
  it("títulos e descrições não se repetem e cabem no resultado do Google", () => {
    const todas = Object.values(PUBLICAS);
    const titulos = todas.map((m) => (m.title as { absolute: string }).absolute);
    expect(new Set(titulos).size).toBe(todas.length);
    expect(new Set(todas.map((m) => m.description)).size).toBe(todas.length);
    for (const t of titulos) expect(t.length).toBeLessThanOrEqual(60);
    for (const m of todas) expect(m.description!.length).toBeLessThanOrEqual(160);
  });
});

it("llms.txt: texto puro com preços, dúvidas e as páginas públicas", async () => {
  const r = await llms();
  expect(r.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
  const t = await r.text();
  for (const s of ["# Revela", "Até 150 convidados: R$ 29,90", "Os convidados precisam baixar algum app?", `${siteOrigin()}/precos`]) expect(t).toContain(s);
});
