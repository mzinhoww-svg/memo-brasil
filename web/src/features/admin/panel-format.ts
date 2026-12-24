import type { MemoEvent } from "@/domain/event";
import { computeRevealStatus } from "@/domain/reveal";
import { hhmm, nearOrDate } from "@/features/guest/format";

const part = (ts: number, tz: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: tz, ...o }).format(new Date(ts));

/** "dom, 12:00": dia da semana curto e hora no fuso do evento; com `now`, a mais de 6 dias vira "14 mar, 12:00". */
export const weekdayTime = (ts: number, tz: string, now?: number) => `${nearOrDate(ts, tz, now)}, ${hhmm(ts, tz)}`;

/** Carimbo da revelação no topo do painel: "Revela dom, 12:00", "Revelada" ou "Fotos na hora". */
export function revealStamp(e: MemoEvent, now: number): string {
  const st = computeRevealStatus(e, now);
  if (st === "desativada") return "Fotos na hora";
  if (st === "revelada") return "Revelada";
  return e.revealAt === null ? "Revela no fim" : `Revela ${weekdayTime(e.revealAt, e.timezone, now)}`;
}

/** "sáb, 14 mar, 23:59": data curta com hora, como nas linhas do desenho. */
export function shortWhen(ts: number, tz: string): string {
  const d = part(ts, tz, { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
  return `${d}, ${hhmm(ts, tz)}`;
}
