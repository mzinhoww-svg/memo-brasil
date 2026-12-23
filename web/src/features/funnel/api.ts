/**
 * Funil de quiz (cliente). O lead não tem dado pessoal: o navegador guarda só o id (uuid) para a oferta acompanhar a pessoa do quiz
 * até a criação do evento. O preço é o do plano, sem prazo: o lead serve para o resultado do quiz e para saber de onde a pessoa veio.
 * Fora da nuvem (modo local de desenvolvimento e testes) o lead é simulado no próprio navegador.
 */
import { readFirstTouch, LAST_TOUCH_KEY } from "@/lib/access/first-touch";
import { browserSupabase } from "@/lib/supabase/client";
import { backendMode } from "@/lib/supabase/env";
import { OFFER_FALLBACK } from "./offer-terms";

export const LEAD_KEY = "mm-funil-lead";
const LOCAL_KEY = "mm-funil-local";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type LeadCreated = { leadId: string; waLink: string | null };
export type LeadView = {
  quiz: string; profile: string | null; guests: number | null;
  planCode: string; priceCents: number; maxGuests: number; maxShots: number | null;
  claimed: boolean; eventId: string | null; paid: boolean;
};
export class FunnelError extends Error {
  constructor(readonly kind: "muitas" | "rede") { super(kind); this.name = "FunnelError"; }
}

export const isLeadId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

export function rememberLead(id: string): void {
  try { if (isLeadId(id)) localStorage.setItem(LEAD_KEY, id); } catch { /* sem armazenamento: a oferta segue pelo link */ }
}
export function readLead(): string | null {
  try { const v = localStorage.getItem(LEAD_KEY); return isLeadId(v) ? v : null; } catch { return null; }
}
export function forgetLead(): void {
  try { localStorage.removeItem(LEAD_KEY); } catch { /* nada a limpar */ }
}

type LocalLead = { id: string; quiz: string; profile: string | null; guests: number | null };
function localLead(): LocalLead | null {
  try { const v = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "null") as LocalLead | null; return v && isLeadId(v.id) ? v : null; } catch { return null; }
}

/** Cria o lead ao fim do quiz. `whatsapp: false` (entrada direta pelo link da oferta) não pede o link do WhatsApp. */
export async function createLead(i: { quiz: string; profile: string | null; guests: number | null; whatsapp: boolean }): Promise<LeadCreated> {
  if (backendMode() !== "supabase") {
    const lead: LocalLead = { id: crypto.randomUUID(), quiz: i.quiz, profile: i.profile, guests: i.guests };
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(lead)); } catch { /* segue só em memória */ }
    rememberLead(lead.id);
    return { leadId: lead.id, waLink: null };
  }
  const origin = readFirstTouch(LAST_TOUCH_KEY) ?? readFirstTouch();
  const r = await browserSupabase().functions.invoke("funnel-lead", {
    body: { quiz: i.quiz, profile: i.profile, guests: i.guests, whatsapp: i.whatsapp, source: origin?.source ?? null, medium: origin?.medium ?? null, campaign: origin?.campaign ?? null },
  });
  if (r.error) throw new FunnelError((r.error as { context?: { status?: number } }).context?.status === 429 ? "muitas" : "rede");
  const d = r.data as { leadId?: unknown; waLink?: unknown } | null;
  if (!isLeadId(d?.leadId)) throw new FunnelError("rede");
  rememberLead(d.leadId);
  const waLink = typeof d.waLink === "string" && /^https:\/\/wa\.me\//.test(d.waLink) ? d.waLink : null;
  return { leadId: d.leadId, waLink };
}

/** O lead, o plano que a página vende e se ele já foi pago; null = lead desconhecido. */
export async function viewLead(leadId: string): Promise<LeadView | null> {
  if (!isLeadId(leadId)) return null;
  if (backendMode() !== "supabase") {
    const l = localLead();
    if (!l || l.id !== leadId) return null;
    return { quiz: l.quiz, profile: l.profile, guests: l.guests, ...OFFER_FALLBACK, claimed: false, eventId: null, paid: false };
  }
  const { data, error } = await browserSupabase().rpc("funnel_lead_view", { p_lead: leadId });
  if (error) throw new FunnelError("rede");
  const d = data as Record<string, unknown> | null;
  if (!d || typeof d.quiz !== "string" || typeof d.planCode !== "string" || typeof d.priceCents !== "number" || typeof d.maxGuests !== "number") return null;
  return {
    quiz: d.quiz, profile: typeof d.profile === "string" ? d.profile : null, guests: typeof d.guests === "number" ? d.guests : null,
    planCode: d.planCode, priceCents: d.priceCents, maxGuests: d.maxGuests, maxShots: typeof d.maxShots === "number" ? d.maxShots : null,
    claimed: d.claimed === true, eventId: typeof d.eventId === "string" ? d.eventId : null, paid: d.paid === true,
  };
}

/**
 * Liga o lead guardado neste navegador ao evento recém-criado, para saber de qual quiz ele veio. Não decide preço nem caminho, e
 * nunca lança: não pode atrapalhar a criação do evento.
 */
export async function claimFunnelOffer(eventId: string): Promise<void> {
  try {
    const leadId = readLead();
    if (!leadId || backendMode() !== "supabase") return;
    const { data, error } = await browserSupabase().rpc("funnel_offer_claim", { p_lead: leadId, p_event: eventId });
    if (!error && !data) forgetLead();
  } catch { /* a origem se perde, o evento não */ }
}

export const brl = (cents: number): string => `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
