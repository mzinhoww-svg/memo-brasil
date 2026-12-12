import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
const env = vi.hoisted(() => ({ mode: "supabase" as "supabase" | "local" }));
vi.mock("@/lib/supabase/env", () => ({ backendMode: () => env.mode }));
vi.mock("@/lib/supabase/client", () => ({ browserSupabase: () => ({ rpc }) }));

import { cancelNoticeWhatsapp, getNoticeAudience, lastNoticeLine, sendNoticeWhatsapp } from "./notice";
import { PainelAviso } from "@/revela/screens/PainelAviso";

beforeEach(() => { env.mode = "supabase"; rpc.mockReset(); });

describe("avisos pelo WhatsApp (API)", () => {
  it("lê só a contagem e o resumo do último aviso", async () => {
    rpc.mockResolvedValue({ data: { enabled: true, optedIn: 12, last: { total: 10, sent: 7, pending: 3, cancelled: 0 } }, error: null });
    expect(await getNoticeAudience("e1")).toEqual({ enabled: true, optedIn: 12, last: { total: 10, sent: 7, pending: 3, cancelled: 0 } });
    expect(rpc).toHaveBeenCalledWith("whatsapp_notice_audience", { p_event: "e1" });
  });
  it("fora da nuvem ou com erro, some (null)", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "forbidden" } });
    expect(await getNoticeAudience("e1")).toBeNull();
    env.mode = "local";
    expect(await getNoticeAudience("e1")).toBeNull();
  });
  it("envia agora ou no horário agendado", async () => {
    rpc.mockResolvedValue({ data: 4, error: null });
    expect(await sendNoticeWhatsapp("e1", "Bolo!")).toBe(4);
    expect(rpc).toHaveBeenLastCalledWith("whatsapp_send_notice", { p_event: "e1", p_text: "Bolo!", p_at: null });
    await sendNoticeWhatsapp("e1", "Bolo!", Date.UTC(2026, 11, 12, 22, 0));
    expect(rpc).toHaveBeenLastCalledWith("whatsapp_send_notice", { p_event: "e1", p_text: "Bolo!", p_at: "2026-12-12T22:00:00.000Z" });
  });
  it("erro no envio ou no cancelamento vira exceção", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "disabled" } });
    await expect(sendNoticeWhatsapp("e1", "x")).rejects.toThrow();
    await expect(cancelNoticeWhatsapp("e1")).rejects.toThrow();
  });
  it("linha do último aviso", () => {
    expect(lastNoticeLine(null)).toBeUndefined();
    expect(lastNoticeLine({ total: 10, sent: 7, pending: 3, cancelled: 0 })).toBe("Último aviso pelo WhatsApp: 7 de 10 enviados · 3 na fila");
    expect(lastNoticeLine({ total: 2, sent: 0, pending: 0, cancelled: 2 })).toBe("Último aviso pelo WhatsApp: cancelado");
  });
});

describe("tela de aviso: Também pelo WhatsApp", () => {
  it("sem convidados com ok, a opção não aparece", () => {
    render(<PainelAviso text="Oi" onText={() => undefined} />);
    expect(screen.queryByRole("switch", { name: /WhatsApp/ })).toBeNull();
  });
  it("mostra a contagem, liga/desliga e o aviso do limite por hora", () => {
    const onToggle = vi.fn();
    const { rerender } = render(<PainelAviso text="Oi" onText={() => undefined} whatsapp={{ count: 80, on: false, note: "até 55 por hora", onToggle }} />);
    const sw = screen.getByRole("switch", { name: /Também pelo WhatsApp/ });
    expect(sw).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText("Para 80 convidados que deram o ok")).toBeInTheDocument();
    expect(screen.queryByText("até 55 por hora")).toBeNull();
    fireEvent.click(sw);
    expect(onToggle).toHaveBeenCalled();
    rerender(<PainelAviso text="Oi" onText={() => undefined} whatsapp={{ count: 80, on: true, note: "até 55 por hora", onToggle }} />);
    expect(screen.getByRole("switch", { name: /Também pelo WhatsApp/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("até 55 por hora")).toBeInTheDocument();
  });
});
