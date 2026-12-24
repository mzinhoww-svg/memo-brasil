import { describe, expect, it } from "vitest";
import type { MemoEvent } from "@/domain/event";
import { passoSemConvidado } from "./sem-convidado";

const at = Date.parse;
// sábado, 14 de março, 19:00 em Cuiabá (UTC-4), seis horas
const ev = { startAt: at("2026-03-14T23:00:00Z"), durationHours: 6, timezone: "America/Cuiaba" } as unknown as MemoEvent;
const passo = (iso: string) => passoSemConvidado(ev, at(iso), { whatsapp: "https://wa.me/?text=oi", qr: "/painel/e1/qr" });

describe("passoSemConvidado", () => {
  it.each([
    ["2026-01-28T12:00:00Z", "Mande o convite no grupo da festa", "Mandar no WhatsApp"],
    ["2026-03-10T12:00:00Z", "Mande o convite no grupo da festa", "Mandar no WhatsApp"],
    ["2026-03-11T12:00:00Z", "Faltam 3 dias", "Mandar no WhatsApp"],
    ["2026-03-12T12:00:00Z", "Faltam 2 dias", "Mandar no WhatsApp"],
    ["2026-03-13T12:00:00Z", "Amanhã é o grande dia!", "Imprimir o QR"],
    ["2026-03-14T03:30:00Z", "Amanhã é o grande dia!", "Imprimir o QR"], // 23:30 de sexta em Cuiabá, já sábado em UTC
    ["2026-03-14T12:00:00Z", "É hoje!", "Mandar no WhatsApp"],
    ["2026-03-15T01:00:00Z", "A festa começou!", "Mostrar o QR"],
  ])("%s: %s", (agora, titulo, acao) => {
    const p = passo(agora)!;
    expect([p.titulo, p.acao]).toEqual([titulo, acao]);
    expect(p.href).toBe(p.whatsapp ? "https://wa.me/?text=oi" : "/painel/e1/qr");
  });
  it("depois do fim não há convite para mandar", () => expect(passo("2026-03-15T06:00:00Z")).toBeNull());
});
