import type { MemoEvent } from "@/domain/event";
import type { FaseDaCor } from "@/components/revela/FaseTag";
import { plural } from "@/lib/plural";
import type { Fase, PainelFasesProps } from "@/revela/screens/PainelFases";
import { shortWhen } from "./panel-format";

const DIA = 86_400_000;
const nf = (n: number) => n.toLocaleString("pt-BR");

/**
 * Bloco principal do painel: a palavra diz se as fotos estão guardadas ou à vista, o número muda com a fase da festa.
 * O número vem sem unidade ("3", não "3 dias") para caber em uma linha; a unidade abre a linha de baixo.
 */
export function blocoPrincipal({ event, fase, cor, now, photos, lastHour, guests }: {
  event: Pick<MemoEvent, "startAt" | "timezone" | "revealEnabled" | "revealAt">; fase: Fase; cor: FaseDaCor; now: number; photos: number; lastHour: number; guests: number;
}): PainelFasesProps["hero"] {
  const { timezone: tz, revealAt } = event;
  const guardadas = cor === "guardada";
  const k = guardadas ? "Fotos guardadas" : event.revealEnabled ? "Fotos reveladas" : "Fotos na hora";
  if (fase === "preparar") {
    const dias = Math.max(0, Math.ceil((event.startAt - now) / DIA));
    const quando = shortWhen(event.startAt, tz);
    const espera = guardadas ? "Ficam guardadas até a revelação" : k;
    return dias === 0 ? { k: espera, n: "Hoje", note: quando } : { k: espera, n: String(dias), note: `${plural(dias, "dia", "dias")} para a festa · ${quando}` };
  }
  if (fase === "festa") return { k, n: nf(photos), note: lastHour > 0 ? `${nf(lastHour)} na última hora` : "nenhuma na última hora" };
  if (fase === "laboratorio") return { k, n: nf(photos), note: revealAt ? `Revelam ${shortWhen(revealAt, tz)}` : "Revelam no fim" };
  return { k, n: nf(photos), note: `de ${nf(guests)} ${plural(guests, "convidado", "convidados")}` };
}
