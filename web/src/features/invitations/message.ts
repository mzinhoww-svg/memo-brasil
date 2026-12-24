/**
 * Mensagem de convite para o WhatsApp (e para a folha de compartilhar do aparelho). Muda com o tipo de evento e o momento:
 * antes (convida e explica), durante (chama para fotografar já) e depois (leva ao álbum). Usa *negrito* do WhatsApp.
 * O código vai junto para quem não consegue abrir o link.
 */
import { endAt, type MemoEvent } from "@/domain/event";

export type InviteEvent = Pick<MemoEvent, "title" | "code" | "category" | "startAt" | "durationHours" | "endedAt" | "shotsPerPerson" | "revealEnabled" | "revealAt" | "revealedAt" | "timezone">;

const HOUR = 3_600_000;

function day(ts: number, tz: string, weekday = true): string {
  const o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", ...(weekday ? { weekday: "long" } : {}) };
  try {
    return new Intl.DateTimeFormat("pt-BR", { ...o, timeZone: tz }).format(ts);
  } catch {
    return new Intl.DateTimeFormat("pt-BR", o).format(ts);
  }
}

const OPENERS: Record<MemoEvent["category"], (t: string) => string> = {
  casamento: (t) => `💍 No casamento *${t}*, cada convidado vai ter uma câmera descartável no próprio celular.`,
  festa: (t) => `🎉 Na festa *${t}*, cada convidado vai ter uma câmera descartável no próprio celular.`,
  empresa: (t) => `📸 No *${t}*, cada participante vai ter uma câmera descartável no próprio celular.`,
  viagem: (t) => `✈️ Na viagem *${t}*, cada um vai ter uma câmera descartável no próprio celular.`,
  outro: (t) => `📸 Em *${t}*, cada convidado vai ter uma câmera descartável no próprio celular.`,
};

const WHY: Record<MemoEvent["category"], string> = {
  casamento: "As fotos de vocês, do jeito que vocês viram a festa, vão virar o álbum mais sincero do casamento.",
  festa: "As melhores fotos da festa são as que os convidados tiram, e todas vão parar num álbum só.",
  empresa: "Todas as fotos vão parar num álbum só, do ponto de vista de quem estava lá.",
  viagem: "Todas as fotos da viagem vão parar num álbum só, sem ficar caçando foto em grupo depois.",
  outro: "Todas as fotos vão parar num álbum só, do ponto de vista de cada convidado.",
};

const poses = (n: MemoEvent["shotsPerPerson"]) =>
  n === null ? "Pode fotografar à vontade." : `Você tem *${n} poses*, como num filme de verdade: escolha bem cada clique 😉`;

export function inviteMessage(e: InviteEvent, url: string, now = Date.now()): string {
  const end = endAt(e);
  const host = (() => { try { return new URL(url).host; } catch { return ""; } })();
  const code = host ? `Se o link não abrir, entre em ${host}/entrar com o código *${e.code}*.` : `Código do evento: *${e.code}*`;

  // depois do evento: leva ao álbum (revelado ou com data)
  if (now >= end) {
    const revealed = !e.revealEnabled || e.revealedAt !== null || (e.revealAt !== null && e.revealAt <= now);
    if (revealed) return `🎞️ As fotos de *${e.title}* foram reveladas! Veja como cada convidado viu a festa:\n👉 ${url}`;
    const when = e.revealAt ? ` em ${day(e.revealAt, e.timezone, false)}` : " em breve";
    return `🎞️ As fotos de *${e.title}* estão guardadas e serão reveladas${when}. Entre agora para receber o aviso quando sair:\n👉 ${url}`;
  }

  // durante (ou a menos de 1 h de começar): fotografar já
  if (now >= e.startAt - HOUR) {
    return [
      `📸 *${e.title}* está acontecendo agora! Abra o link e fotografe com a câmera do evento, sem baixar nada.`,
      poses(e.shotsPerPerson),
      e.revealEnabled ? "As fotos só aparecem na revelação: surpresa garantida 🎞️" : "",
      `👉 ${url}`,
    ].filter(Boolean).join("\n");
  }

  // antes: convida, explica e dá o motivo
  const how = [
    `É só abrir o link no dia (${day(e.startAt, e.timezone)}), sem baixar aplicativo. ${poses(e.shotsPerPerson)}`,
    WHY[e.category],
    ...(e.revealEnabled ? ["E tem surpresa: as fotos ficam guardadas e só são reveladas depois, para todo mundo ao mesmo tempo 🎞️"] : []),
  ];
  return [OPENERS[e.category](e.title), "", ...how, "", `👉 ${url}`, code].join("\n");
}

/** Link que abre o WhatsApp com o convite pronto, para a pessoa escolher a conversa. */
export const whatsappInvite = (e: InviteEvent, url: string, now = Date.now()) => `https://wa.me/?text=${encodeURIComponent(inviteMessage(e, url, now))}`;

/** Primeira frase do convite, sem as marcas de negrito do WhatsApp, para mostrar o que vai ser enviado. */
export const invitePreview = (e: InviteEvent, url: string, now = Date.now()) => inviteMessage(e, url, now).split("\n", 1)[0].replaceAll("*", "");
