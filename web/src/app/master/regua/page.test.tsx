// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Regua from "./page";
import { REGUA_REF } from "@/revela/screens/MasterRegua";

const m = vi.hoisted(() => ({ rpc: vi.fn(), call: vi.fn(), refresh: vi.fn() }));
vi.mock("../data", () => ({ requireRole: async () => ({ sb: {}, role: "master" }), rpc: m.rpc }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: m.refresh }) }));
vi.mock("@/lib/supabase/client", () => ({ browserSupabase: () => ({ rpc: m.call }) }));
afterEach(cleanup);
beforeEach(() => { m.rpc.mockReset(); m.call.mockReset(); m.refresh.mockReset(); });

it("pede o período ao servidor e mostra as etapas com os números", async () => {
  m.rpc.mockResolvedValue({ state: "ok", data: REGUA_REF });
  render(await Regua({ searchParams: Promise.resolve({ d: "7" }) }));
  expect(m.rpc).toHaveBeenCalledWith({}, "admin_regua", { p_days: 7 });
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Régua");
  expect(screen.getByRole("heading", { name: "Câmera pronta" })).toBeTruthy();
  expect(screen.getAllByRole("switch")).toHaveLength(REGUA_REF.steps.length);
  expect(screen.getByRole("link", { name: "Desde o começo" }).getAttribute("href")).toBe("/master/regua?d=tudo");
  // nenhum botão de envio na tela
  expect(screen.queryByRole("button", { name: /enviar/i })).toBeNull();
});

it("período desconhecido vira 30 dias; desde o começo vai como null", async () => {
  m.rpc.mockResolvedValue({ state: "ok", data: REGUA_REF });
  render(await Regua({ searchParams: Promise.resolve({ d: "999" }) }));
  expect(m.rpc).toHaveBeenLastCalledWith({}, "admin_regua", { p_days: 30 });
  cleanup();
  render(await Regua({ searchParams: Promise.resolve({ d: "tudo" }) }));
  expect(m.rpc).toHaveBeenLastCalledWith({}, "admin_regua", { p_days: null });
});

it("a chave pede motivo e só chama admin_regua_set (nada é enviado)", async () => {
  m.rpc.mockResolvedValue({ state: "ok", data: REGUA_REF });
  m.call.mockResolvedValue({ error: null });
  render(await Regua({ searchParams: Promise.resolve({}) }));
  fireEvent.click(screen.getByRole("switch", { name: "Desligar Câmera pronta" }));
  expect(screen.getByText('Desligar "Câmera pronta"?')).toBeTruthy();
  const box = screen.getByRole("textbox");
  fireEvent.change(box, { target: { value: "Pausar enquanto revejo o texto" } });
  fireEvent.click(screen.getByRole("button", { name: "Desligar etapa" }));
  await waitFor(() => expect(m.call).toHaveBeenCalledWith("admin_regua_set", { p_kind: "ativ_criado", p_enabled: false, p_reason: "Pausar enquanto revejo o texto" }));
  await waitFor(() => expect(m.refresh).toHaveBeenCalled());
});

it("servidor nega: estado sem permissão", async () => {
  m.rpc.mockResolvedValue({ state: "denied" });
  render(await Regua({ searchParams: Promise.resolve({}) }));
  expect(screen.getByText("Sem permissão para ver estes dados.")).toBeTruthy();
});
