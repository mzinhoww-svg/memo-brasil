/** Passos do anfitrião entre criar a câmera e pagar (specs/projects/paywall-na-pratica, fase 5). O banco guarda só a primeira vez de cada um. */
import { browserSupabase } from "@/lib/supabase/client";
import { backendMode } from "@/lib/supabase/env";

export type EventStep = "convite_enviado" | "plano_visto" | "pagamento_aberto";

/** Não devolve promessa de propósito: ninguém espera pela medição, e uma falha aqui não aparece para a pessoa. */
export function markStep(eventId: string, step: EventStep): void {
  if (backendMode() !== "supabase") return;
  try {
    browserSupabase().rpc("event_step_mark", { p_event: eventId, p_step: step }).then(() => undefined, () => undefined);
  } catch { /* só a medição se perde */ }
}
