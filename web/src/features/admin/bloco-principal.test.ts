import { describe, expect, it } from "vitest";
import { blocoPrincipal } from "./bloco-principal";

const DIA = 86_400_000;
const inicio = Date.UTC(2027, 2, 13, 16, 30);
const event = { startAt: inicio, timezone: "UTC", revealEnabled: true, revealAt: inicio + DIA };
const base = { event, now: inicio, photos: 1248, lastHour: 0, guests: 32, cor: "guardada" as const };

describe("bloco principal do painel", () => {
  it("antes da festa: o número vem sozinho e a unidade abre a linha de baixo", () => {
    expect(blocoPrincipal({ ...base, fase: "preparar", now: inicio - 3 * DIA })).toEqual({ k: "Ficam guardadas até a revelação", n: "3", note: "dias para a festa · sáb, 13 de mar, 16:30" });
    expect(blocoPrincipal({ ...base, fase: "preparar", now: inicio - DIA }).note).toMatch(/^dia para a festa/);
    expect(blocoPrincipal({ ...base, fase: "preparar" }).n).toBe("Hoje");
  });
  it("conta dias do calendário da festa: amanhã à noite é 1 dia, hoje mais tarde é Hoje", () => {
    expect(blocoPrincipal({ ...base, fase: "preparar", now: inicio - 1.4 * DIA })).toMatchObject({ n: "1", note: expect.stringMatching(/^dia para a festa/) });
    expect(blocoPrincipal({ ...base, fase: "preparar", now: inicio - 0.3 * DIA }).n).toBe("Hoje");
  });
  it("na festa e no filme as fotos estão guardadas", () => {
    expect(blocoPrincipal({ ...base, fase: "festa", lastHour: 38 })).toEqual({ k: "Fotos guardadas", n: "1.248", note: "38 na última hora" });
    expect(blocoPrincipal({ ...base, fase: "laboratorio" })).toMatchObject({ k: "Fotos guardadas", note: expect.stringMatching(/^Revelam dom/) });
  });
  it("revelada antes do fim da festa: não diz que está guardada", () => {
    expect(blocoPrincipal({ ...base, fase: "festa", cor: "revelada" }).k).toBe("Fotos reveladas");
    expect(blocoPrincipal({ ...base, fase: "revelado", cor: "revelada" })).toMatchObject({ k: "Fotos reveladas", note: "de 32 convidados" });
  });
  it.each(["preparar", "festa", "revelado"] as const)("sem revelação, em %s: nunca guardada", (fase) => {
    const hero = blocoPrincipal({ ...base, event: { ...event, revealEnabled: false, revealAt: null }, cor: "revelada", fase });
    expect(hero.k).toBe("Fotos na hora");
  });
});
