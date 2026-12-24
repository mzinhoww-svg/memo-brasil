import { describe, expect, it } from "vitest";
import { createEvent, type EventInput } from "./service";
import { RepositoryError, type Repositories, type User } from "@/repositories";

const input: EventInput = { title: "Festa", category: "festa", durationHours: 3, reveal: { enabled: false } as never, cameraStyle: "original", capacity: 10, shotsPerPerson: 5, everyoneSeesAll: true, palette: "salvia", eventFont: "birthstone-bounce" as never };
const host = { id: "u1", name: "Ana" } as User;
const repos = (save: () => Promise<never>) => ({ events: { getByCode: async () => null, save } }) as unknown as Repositories;

describe("createEvent", () => {
  it("falha de gravação no repositório vira resultado de erro, não exceção que trava a tela", async () => {
    const r = await createEvent(repos(() => Promise.reject(new RepositoryError("invalid", "new row violates check constraint"))), host, input, Date.now());
    expect(r.ok).toBe(false);
  });
});

import { createMemoryRepositories } from "@/repositories/memory";
import { endAt, eventStatus } from "@/domain/event";
import { joinEvent } from "@/features/participants/service";
import { endEventNow, setEndIn, updateSettings } from "./service";

describe("updateSettings hostName", () => {
  it("o anfitrião edita o nome que aparece no convite", async () => {
    const repos = createMemoryRepositories();
    const c = await createEvent(repos, host, { ...input, reveal: { enabled: false } as never }, Date.now());
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    const r = await updateSettings(repos, c.event.id, { hostName: "Emy e Igor" });
    expect(r.ok && r.event.hostName).toBe("Emy e Igor");
    expect((await repos.events.get(c.event.id))?.hostName).toBe("Emy e Igor");
  });
});

describe("data da festa", () => {
  const H = 3_600_000;
  const NOW = Date.UTC(2027, 0, 10, 15);
  const reveal = { enabled: true, kind: "ao-terminar", days: 1, date: "", time: "", timezone: "America/Cuiaba" } as const;

  it("festa daqui a 45 dias guarda o começo escolhido, dura só a festa e revela no fim dela", async () => {
    const startAt = NOW + 45 * 24 * H;
    const r = await createEvent(createMemoryRepositories(), host, { ...input, startAt, durationHours: 6, reveal }, NOW);
    expect(r).toMatchObject({ ok: true, event: { startAt, durationHours: 6, revealAt: startAt + 6 * H, createdAt: NOW } });
  });
  it("começo no passado vira agora", async () => {
    const r = await createEvent(createMemoryRepositories(), host, { ...input, startAt: NOW - 2 * H, reveal }, NOW);
    expect(r).toMatchObject({ ok: true, event: { startAt: NOW, revealAt: NOW + 3 * H } });
  });
  it("antes do começo dá para entrar, encerrar, e o novo fim conta a partir do começo", async () => {
    const repos = createMemoryRepositories();
    const startAt = NOW + 45 * 24 * H;
    const r = await createEvent(repos, host, { ...input, startAt, reveal }, NOW);
    if (!r.ok) throw new Error();
    expect(await joinEvent(repos, { id: "g1", name: "Bia", createdAt: 1 }, r.event.code, "Bia", NOW)).toMatchObject({ ok: true });
    const mudou = await setEndIn(repos, r.event.id, 1, NOW);
    expect(mudou).toMatchObject({ ok: true, event: { startAt, durationHours: 1, revealAt: startAt + H } });
    const fim = await endEventNow(repos, r.event.id, NOW + H);
    expect(fim && endAt(fim)).toBe(NOW + H);
    expect(fim && eventStatus(fim, NOW + H)).toBe("encerrado");
  });
});

describe("guestDownloadHigh", () => {
  it("nasce permitido, grava a escolha do assistente e o anfitrião altera nos ajustes", async () => {
    const repos = createMemoryRepositories();
    const a = await createEvent(repos, host, { ...input, reveal: { enabled: false } as never }, Date.now());
    expect(a.ok && a.event.guestDownloadHigh).toBe(true);
    const b = await createEvent(repos, host, { ...input, reveal: { enabled: false } as never, guestDownloadHigh: false }, Date.now());
    expect(b.ok && b.event.guestDownloadHigh).toBe(false);
    if (!a.ok) return;
    const r = await updateSettings(repos, a.event.id, { guestDownloadHigh: false });
    expect(r.ok && r.event.guestDownloadHigh).toBe(false);
    expect((await repos.events.get(a.event.id))?.guestDownloadHigh).toBe(false);
  });
});
