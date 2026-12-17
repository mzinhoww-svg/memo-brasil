// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Anfitrioes from "./page";

const m = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("../data", () => ({ requireRole: async () => ({ sb: {}, role: "master" }), rpc: m.rpc }));
afterEach(cleanup);
beforeEach(() => m.rpc.mockReset());

const summary = { total: 1, whatsapp: 1, sem_whatsapp: 0, saiu: 0, ofertas: 1, oferta_ativa: 1, pagantes: 0, gratis: 1 };
const item = {
  userId: "00000000-0000-4000-8000-000000000001", name: "Ana Ribeiro", email: "ana@x.test", provider: "google", accountAt: null, lastSignInAt: null,
  eventsCount: 1, activeEvents: 1, lastEvent: { id: "e1", code: "K7M2QX9P", title: "Casamento", startAt: "2026-12-20T20:00:00Z", endAt: "2026-12-21T04:00:00Z", planCode: "gratis", planName: "Grátis", source: "gratis" },
  whatsapp: { state: "confirmado", phone: "5565999115757", at: null }, offersOptin: { on: true, phone: null, at: null, revokedAt: null },
  offer: null, messages: { sent: 0, pending: 0, lastKind: null, lastSentAt: null }, payments: { paid: 0, paidCents: 0 },
};

it("pede o filtro, a busca e a página ao servidor e mostra a linha com o telefone", async () => {
  m.rpc.mockResolvedValue({ state: "ok", data: { total: 1, summary, items: [item] } });
  render(await Anfitrioes({ searchParams: Promise.resolve({ f: "whatsapp", q: "Ana", p: "2" }) }));
  expect(m.rpc).toHaveBeenCalledWith({}, "admin_crm_hosts", { p_limit: 25, p_offset: 25, p_search: "Ana", p_filter: "whatsapp" });
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Anfitriões");
  expect(screen.getByText("(65) 99911-5757")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Ana Ribeiro" }).getAttribute("href")).toBe("/master/anfitrioes/00000000-0000-4000-8000-000000000001");
  // só leitura: nenhum botão de envio
  expect(screen.queryByRole("button", { name: /enviar/i })).toBeNull();
});

it("filtro desconhecido não vai para o servidor", async () => {
  m.rpc.mockResolvedValue({ state: "ok", data: { total: 0, summary: { ...summary, total: 0 }, items: [] } });
  render(await Anfitrioes({ searchParams: Promise.resolve({ f: "qualquer" }) }));
  expect(m.rpc).toHaveBeenCalledWith({}, "admin_crm_hosts", expect.objectContaining({ p_filter: null, p_offset: 0 }));
  expect(screen.getByText("Ninguém criou evento ainda.")).toBeTruthy();
});

it("servidor nega: estado sem permissão", async () => {
  m.rpc.mockResolvedValue({ state: "denied" });
  render(await Anfitrioes({ searchParams: Promise.resolve({}) }));
  expect(screen.getByText("Sem permissão para ver estes dados.")).toBeTruthy();
});
