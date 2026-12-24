import { eventStatus, type MemoEvent } from "@/domain/event";
import type { NextStepProps } from "@/components/revela/NextStep";
import { daysBetween } from "@/features/events/wizard-time";

/**
 * Próximo passo do painel enquanto ninguém entrou (specs/projects/paywall-na-pratica, seção 4). Os dias são os do calendário no fuso
 * do evento, como nos lembretes do WhatsApp. `whatsapp` é o link pronto com o convite. `null` = a festa já acabou.
 */
export function passoSemConvidado(event: MemoEvent, now: number, { whatsapp, qr }: { whatsapp: string; qr: string }): NextStepProps | null {
  if (eventStatus(event, now) === "encerrado") return null;
  if (now >= event.startAt) return { titulo: "A festa começou!", texto: "Ninguém entrou na câmera ainda. Mostre o QR na entrada e nas mesas.", acao: "Mostrar o QR", href: qr, icone: "qr" };
  const mandar = { acao: "Mandar no WhatsApp", href: whatsapp, whatsapp: true, icone: "enviar" as const };
  const dias = daysBetween(now, event.startAt, event.timezone);
  if (dias <= 0) return { ...mandar, titulo: "É hoje!", texto: "Mande o convite no grupo da festa. Quem toca no link já entra na câmera." };
  if (dias === 1) return { titulo: "Amanhã é o grande dia!", texto: "Imprima o QR e coloque nas mesas. Os convidados apontam o celular e fotografam, sem baixar nada.", acao: "Imprimir o QR", href: qr, icone: "qr" };
  if (dias <= 3) return { ...mandar, titulo: `Faltam ${dias} dias`, texto: "Ninguém entrou ainda. Mande o convite no grupo da festa." };
  return { ...mandar, titulo: "Mande o convite no grupo da festa", texto: "Quem toca no link entra na câmera, sem baixar nada. Dá para entrar antes do dia." };
}
