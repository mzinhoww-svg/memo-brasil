import { inviteUrl } from "./links";
import { inviteMessage, type InviteEvent } from "./message";

/** Compartilha o convite do evento (folha do aparelho) ou, sem ela, copia. Nunca diz "copiado" sem ter copiado. */
export async function shareInvite(event: InviteEvent, origin: string, table?: string, now = Date.now()): Promise<"compartilhado" | "copiado" | "falhou"> {
  const link = inviteUrl(origin, event.code, table);
  const text = inviteMessage(event, link, now);
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title: event.title, text });
      return "compartilhado";
    } catch {
      /* cancelado: cai para copiar */
    }
  }
  return (await copyText(text)) ? "copiado" : "falhou";
}

export async function copyText(value: string): Promise<boolean> {
  try {
    if (typeof navigator === "undefined" || !navigator.clipboard) return false;
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
