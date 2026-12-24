// @vitest-environment jsdom
/* Master · Acessos: papéis, períodos e estados (vazio, erro) da tela de estatísticas de acesso. */
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlatformRole } from "@/lib/master/access";

const m = vi.hoisted(() => ({ session: vi.fn(), rpc: vi.fn() }));
vi.mock("../data", async () => {
  const { requireRole } = await import("../gate");
  const rpc = async (sb: { rpc: (n: string, a?: unknown) => Promise<{ data: unknown; error: { code?: string; message: string } | null }> }, name: string, args?: Record<string, unknown>) => {
    const { data, error } = await sb.rpc(name, args ?? {});
    if (!error) return { state: "ok", data };
    return error.code === "MM004" || /forbidden/i.test(error.message) ? { state: "denied" } : { state: "error", message: error.message };
  };
  return { requireRole, rpc };
});
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_NOT_FOUND"); }, useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }), usePathname: () => "/master/acessos" }));
vi.mock("@/lib/master/server", () => ({ masterAccess: m.session, printedAlbumOn: vi.fn(async () => true) }));

import Acessos from "./page";

const STATS = {
  days: 7, generatedAt: "2026-11-17T12:00:00Z",
  totals: { visitors: 120, views: 300, entries: 90 },
  series: Array.from({ length: 7 }, (_, i) => ({ day: `2026-11-${String(11 + i).padStart(2, "0")}`, visitors: i * 5, views: i * 12 })),
  sources: [{ source: "Instagram", medium: "social", entries: 40, visitors: 38 }, { source: "Direto", medium: "direto", entries: 30, visitors: 28 }, { source: "Google", medium: "orgânico", entries: 20, visitors: 19 }],
  campaigns: [{ campaign: "lancamento", source: "Instagram", entries: 25 }],
  referrers: [{ host: "l.instagram.com", entries: 40 }],
  pages: [{ path: "/", views: 100, visitors: 80 }, { path: "/e/:codigo/agora", views: 60, visitors: 30 }],
  devices: [{ device: "celular", visitors: 90 }, { device: "computador", visitors: 30 }],
  browsers: [{ browser: "Chrome", visitors: 70 }],
  countries: [{ country: "BR", visitors: 110 }, { country: "PT", visitors: 10 }],
};
const CONV = { days: 7, rows: [
  { source: "Facebook", medium: "parceria", campaign: "promo-nov", events: 4, activated: 2, paid: 1, revenueCents: 14700 },
  { source: "Sem registro", medium: "—", campaign: null, events: 3, activated: 0, paid: 0, revenueCents: 0 },
], rowsLast: [{ source: "YouTube", medium: "video", campaign: "canal-x", events: 4, activated: 2, paid: 1, revenueCents: 14700 }] };
const WEEK = { weeks: 8, rows: [
  { week: "2026-11-16", events: 7, activated: 2, hosts: 6, hostsWhatsapp: 1, atLimit: 1, offersCreated: 1, offersOpened: 1, offersPaid: 0, paid: 0, orders: 3, ordersExpired: 1 },
] };
const FUNIL = { weeks: 8, generatedAt: "2026-12-29T12:00:00Z", measuredSince: "2026-12-24T18:00:00Z", rows: [
  { week: "2026-12-21", created: 10, invited: 6, guest1: 5, guest10: 1, plan: 3, checkout: 2, paid: 1 },
  { week: "2026-12-14", created: 0, invited: 0, guest1: 0, guest10: 0, plan: 0, checkout: 0, paid: 0 },
], sales: [
  { plan: "Festa", code: "ate150", sold: 2, grossCents: 5980, refundedCents: 0, feeCents: 160 },
  { plan: "Até 50", code: "ate50", sold: 1, grossCents: 990, refundedCents: 0, feeCents: null },
] };
const as = (role: PlatformRole | null, data: unknown = STATS, error: { code?: string; message: string } | null = null) => {
  m.rpc.mockImplementation(async (name: string) => (name === "admin_conversion_by_origin" && !error ? { data: CONV, error: null }
    : name === "admin_conversion_weekly" && !error ? { data: WEEK, error: null }
    : name === "admin_event_funnel" && !error ? { data: FUNIL, error: null } : { data, error }));
  m.session.mockResolvedValue({ access: role ? "ok" : "forbidden", role, sb: role ? { rpc: m.rpc } : null, user: { name: "x" } });
};
const open = async (ui: Promise<ReactNode>) => render(<>{await ui}</>);
const sp = (o: { dias?: string }) => Promise.resolve(o);
beforeEach(() => { m.session.mockReset(); m.rpc.mockReset(); });
afterEach(cleanup);

describe("Master · Acessos", () => {
  it("semana a semana: avisos ligados, ativação, limite, ofertas, pagos e expirados", async () => {
    as("master");
    await open(Acessos({ searchParams: sp({ dias: "7" }) }));
    expect(screen.getByRole("heading", { name: "Semana a semana" })).toBeInTheDocument();
    for (const t of ["16/11", "2 · 29%", "1 de 6", "1 · 1 · 0", "1 de 3"]) expect(screen.getByText(t)).toBeInTheDocument();
    expect(m.rpc).toHaveBeenCalledWith("admin_conversion_weekly", { p_weeks: 8 });
  });
  it("funil do evento: % dos criados, 'sem dado' antes da medição e semana vazia sem divisão por zero", async () => {
    as("master");
    await open(Acessos({ searchParams: sp({ dias: "7" }) }));
    expect(m.rpc).toHaveBeenCalledWith("admin_event_funnel", { p_weeks: 8 });
    expect(screen.getByRole("heading", { name: "Da câmera criada à compra" })).toBeInTheDocument();
    for (const t of ["6 · 60%", "5 · 50%", "3 · 30%", "2 · 20%"]) expect(screen.getByText(t)).toBeInTheDocument();
    expect(screen.getAllByText("sem dado").length).toBe(3); // convite, plano e pagamento da semana anterior à medição
    expect(screen.getAllByText("0 · —").length).toBe(3);
  });
  it("vendas por plano: líquido com a taxa, aviso sem ela e aviso de poucas vendas", async () => {
    as("master");
    await open(Acessos({ searchParams: sp({ dias: "7" }) }));
    expect(screen.getByText("R$ 58,20")).toBeInTheDocument();
    expect(screen.getByText("taxa não informada")).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("Poucas vendas para comparar (3 no total; o mínimo é 25 em cada plano).");
  });
  it("sem a função no banco, a tela abre como antes", async () => {
    as("master");
    const antes = m.rpc.getMockImplementation()!;
    m.rpc.mockImplementation(async (n: string, a?: unknown) => (n === "admin_event_funnel" ? { data: null, error: { message: "não existe" } } : antes(n, a)));
    await open(Acessos({ searchParams: sp({ dias: "7" }) }));
    expect(screen.queryByRole("heading", { name: "Da câmera criada à compra" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Semana a semana" })).toBeInTheDocument();
  });
  it("conversão por origem: eventos, com convidado, pagos e receita por origem do primeiro acesso", async () => {
    as("master");
    await open(Acessos({ searchParams: sp({ dias: "7" }) }));
    expect(screen.getByRole("heading", { name: "Conversão por origem" })).toBeInTheDocument();
    expect(screen.getByText("promo-nov")).toBeInTheDocument();
    expect(screen.getAllByText("2 · 50%").length).toBe(2);
    expect(screen.getAllByText("1 · 25%").length).toBe(2);
    expect(screen.getAllByText("R$ 147,00").length).toBe(2);
    expect(screen.getByText("Sem registro")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Conversão pela última origem" })).toBeInTheDocument();
    expect(screen.getByText("canal-x")).toBeInTheDocument();
    expect(m.rpc).toHaveBeenCalledWith("admin_conversion_by_origin", { p_days: 7 });
  });
  it("mostra totais, origem, páginas, aparelhos e países (com nomes em português)", async () => {
    as("master");
    await open(Acessos({ searchParams: sp({ dias: "7" }) }));
    expect(screen.getByRole("heading", { level: 1, name: "Acessos" })).toBeTruthy();
    expect(screen.getAllByText("120").length).toBeGreaterThan(0); // cartão e total do gráfico
    expect(screen.getByText("300")).toBeTruthy();
    expect(screen.getByText("2,5")).toBeTruthy(); // 300 vistas ÷ 120 visitantes
    expect(screen.getAllByText("Instagram").length).toBe(2); // origem e campanha
    expect(screen.getByText("Rede social")).toBeTruthy();
    expect(screen.getByText("Busca")).toBeTruthy();
    expect(screen.getByText("l.instagram.com")).toBeTruthy();
    expect(screen.getByText("/e/:codigo/agora")).toBeTruthy();
    expect(screen.getByText("Brasil")).toBeTruthy();
    expect(screen.getByText("Portugal")).toBeTruthy();
    expect(screen.getByText("Campanhas (UTM)")).toBeTruthy();
    expect(screen.getByText("lancamento")).toBeTruthy();
    expect(screen.getByRole("img", { name: /Visitantes por dia/ })).toBeTruthy();
  });
  it("o período vem da URL (só 1, 7, 30 ou 90) e é pedido à RPC; o ativo fica marcado", async () => {
    as("master");
    const { container } = await open(Acessos({ searchParams: sp({ dias: "30" }) }));
    expect(m.rpc).toHaveBeenCalledWith("admin_access_stats", { p_days: 30 });
    expect(container.querySelector(".seg a.on")?.textContent).toBe("30 dias");
    cleanup(); m.rpc.mockClear();
    await open(Acessos({ searchParams: sp({ dias: "999" }) }));
    expect(m.rpc).toHaveBeenCalledWith("admin_access_stats", { p_days: 7 });
  });
  it("support e auditor abrem a leitura; quem não tem papel não abre", async () => {
    for (const role of ["support", "auditor"] as const) { cleanup(); as(role); await open(Acessos({ searchParams: sp({}) })); expect(screen.getByText("Visitantes por dia")).toBeTruthy(); }
    cleanup(); as(null);
    await expect(Acessos({ searchParams: sp({}) })).rejects.toThrow();
  });
  it("sem nenhuma visita medida mostra o estado vazio explicando que a medição começou", async () => {
    as("master", { ...STATS, totals: { visitors: 0, views: 0, entries: 0 } });
    await open(Acessos({ searchParams: sp({}) }));
    expect(screen.getByText("Ainda sem visitas medidas")).toBeTruthy();
  });
  it("erro e falta de permissão do servidor viram os estados da tela", async () => {
    as("master", null, { message: "boom" });
    await open(Acessos({ searchParams: sp({}) }));
    expect(screen.getByText("Não foi possível carregar")).toBeTruthy();
    cleanup(); as("master", null, { code: "MM004", message: "forbidden" });
    await open(Acessos({ searchParams: sp({}) }));
    expect(screen.getByText("Sem permissão para ver estes dados.")).toBeTruthy();
  });
});
