import type { MemoEvent } from "@/domain/event";
import type { Fase } from "@/domain/reveal";
import { plural } from "@/lib/plural";
import { daysBetween } from "@/features/events/wizard-time";
import { shortWhen } from "./panel-format";

/** Etapa da festa no painel (a cor é outra coisa: ver `Fase` em domain/reveal.ts). */
export type EtapaPainel = "preparar" | "festa" | "laboratorio" | "revelado";
export interface BlocoPrincipal { k: string; n: string; note: string }

const nf = (n: number) => n.toLocaleString("pt-BR");

/**
 * Bloco principal do painel: a palavra diz se as fotos estão guardadas ou à vista, o número muda com a fase da festa.
 * O número vem sem unidade ("3", não "3 dias") para caber em uma linha; a unidade abre a linha de baixo.
 */
export function blocoPrincipal({ event, fase, cor, now, photos, lastHour, guests }: {
  event: Pick<MemoEvent, "startAt" | "timezone" | "revealEnabled" | "revealAt">; fase: EtapaPainel; cor: Fase; now: number; photos: number; lastHour: number; guests: number;
}): BlocoPrincipal {
  const { timezone: tz, revealAt } = event;
  const guardadas = cor === "guardada";
  const k = guardadas ? "Fotos guardadas" : event.revealEnabled ? "Fotos reveladas" : "Fotos na hora";
  if (fase === "preparar") {
    const dias = Math.max(0, daysBetween(now, event.startAt, tz)); // dias de calendário: festa amanhã à noite é "1", não "2"
    const quando = shortWhen(event.startAt, tz);
    const espera = guardadas ? "Ficam guardadas até a revelação" : k;
    return dias === 0 ? { k: espera, n: "Hoje", note: quando } : { k: espera, n: String(dias), note: `${plural(dias, "dia", "dias")} para a festa · ${quando}` };
  }
  if (fase === "festa") return { k, n: nf(photos), note: lastHour > 0 ? `${nf(lastHour)} na última hora` : "nenhuma na última hora" };
  if (fase === "laboratorio") return { k, n: nf(photos), note: revealAt ? `Revelam ${shortWhen(revealAt, tz)}` : "Revelam no fim" };
  if (photos === 0) return { k, n: "0", note: "ninguém fotografou" };
  return { k, n: nf(photos), note: `de ${nf(guests)} ${plural(guests, "convidado", "convidados")}` };
}
