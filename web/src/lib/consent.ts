import type { SupabaseClient } from "@supabase/supabase-js";

/** Versões publicadas em `legal_documents` (migrations 20261022001300, 20261118000100, 20261117000400, 20261119000100 e 20261209000200). Origem: texto fornecido pelo operador; nenhuma revisão jurídica profissional registrada. */
export const TERMS_VERSION = "2026-12-09-v3"; // v2: seção 11 (busca facial opcional); v3: WhatsApp opcional na entrada (seção 2)
export const PRIVACY_VERSION = "2026-12-09-v5"; // v2: avisos por WhatsApp; v3: seção 11 (busca facial opcional); v4: seção 6 (medição de acesso sem cookies); v5: número guardado na conta e novidades

export type ConsentRole = "organizador" | "convidado";
export type ConsentContext = "criar-evento" | "entrar-evento";
/** Duas afirmações separadas: aceite contratual dos Termos e ciência da Política (que não é consentimento genérico). */
export type ConsentAcks = { termsAccepted: boolean; privacyAcknowledged: boolean };
export type ConsentInput = { termsVersion: string; privacyVersion: string; role: ConsentRole; eventId: string | null; context: ConsentContext } & ConsentAcks;

export class ConsentError extends Error {
  constructor(message = "Não foi possível registrar o seu aceite.") {
    super(message);
    this.name = "ConsentError";
  }
}

export const currentConsent = (role: ConsentRole, eventId: string | null, acks: ConsentAcks): ConsentInput => ({
  termsVersion: TERMS_VERSION, privacyVersion: PRIVACY_VERSION, role, eventId, context: role === "organizador" ? "criar-evento" : "entrar-evento", ...acks,
});

/** Grava o aceite no servidor (ator, horário e auditoria são do banco). Falha vira ConsentError: a tela não pode seguir como se tivesse gravado. */
export async function recordConsent(input: ConsentInput, client?: SupabaseClient): Promise<void> {
  if (input.role !== "organizador" && input.role !== "convidado") throw new ConsentError();
  if (!input.termsAccepted || !input.privacyAcknowledged) throw new ConsentError(); // nada vale por omissão: o servidor também recusa
  // import sob demanda: as versões dos textos (acima) são lidas pelas páginas de Termos e Privacidade, que não usam o SDK
  const sb = client ?? (await import("./supabase/client")).browserSupabase();
  const { error } = await sb.rpc("record_consent", {
    p_terms_version: input.termsVersion, p_privacy_version: input.privacyVersion, p_role: input.role, p_event_id: input.eventId,
    p_terms_accepted: input.termsAccepted, p_privacy_ack: input.privacyAcknowledged, p_context: input.context,
  });
  if (error) throw new ConsentError();
}
