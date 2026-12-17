/** CRM dos anfitriões (Master, só leitura): tipos do que admin_crm_hosts / admin_crm_host devolvem e o texto de cada célula.
 *  Fuso de Cuiabá, pt-BR. Nada aqui envia mensagem: envio é só pela fila do gateway, no ritmo de sempre. */
import { fullDay, relWhen } from "@/app/master/format";
import type { Tone } from "./people";

export const CRM_PER_PAGE = 25;
export const CRM_FILTERS = ["whatsapp", "sem_whatsapp", "saiu", "ofertas", "oferta_ativa", "pagantes", "gratis"] as const;
export type CrmFilter = (typeof CRM_FILTERS)[number];
export const validCrmFilter = (f: string | undefined): CrmFilter | undefined => (CRM_FILTERS as readonly string[]).includes(f ?? "") ? (f as CrmFilter) : undefined;
export const CRM_FILTER_LABEL: Record<CrmFilter, string> = {
  whatsapp: "Com WhatsApp", sem_whatsapp: "Sem WhatsApp", saiu: "Pediram SAIR", ofertas: "Aceitam ofertas",
  oferta_ativa: "Desconto valendo", pagantes: "Pagantes", gratis: "Só grátis",
};
export type CrmSummary = Record<"total" | CrmFilter, number>;

type WaState = "confirmado" | "saiu" | "nao";
type OfferState = "ativa" | "usada" | "vencida";
export interface CrmOffer { kind: "boas_vindas" | "limite" | "proximo"; percent: number; expiresAt: string; state: OfferState; eventCode?: string; createdAt?: string; redeemedAt?: string | null }
export interface CrmHostItem {
  userId: string; name: string | null; email: string | null; provider: string; accountAt: string | null; lastSignInAt: string | null;
  eventsCount: number; activeEvents: number;
  lastEvent: { id: string; code: string; title: string; startAt: string; endAt: string; planCode: string; planName: string | null; source: string } | null;
  whatsapp: { state: WaState; phone: string | null; at: string | null };
  offersOptin: { on: boolean; phone: string | null; at: string | null; revokedAt: string | null };
  offer: CrmOffer | null;
  messages: { sent: number; pending: number; lastKind: string | null; lastSentAt: string | null };
  payments: { paid: number; paidCents: number };
}
export interface CrmHostDetail {
  userId: string; name: string | null; email: string | null; provider: string; accountAt: string | null; lastSignInAt: string | null; deletionRequested: boolean;
  whatsapp: { state: WaState; phone: string | null; optinAt: string | null; revokedAt: string | null };
  offersOptin: { on: boolean; phone: string | null; at: string | null; revokedAt: string | null };
  events: { id: string; code: string; title: string; isTest: boolean; createdAt: string; startAt: string; endAt: string; active: boolean;
            planCode: string; planName: string | null; source: string; guests: number; offer: CrmOffer | null }[];
  messages: { kind: string; status: string; eventCode: string; eventTitle: string; sendAfter: string; sentAt: string | null; attempts: number; error: string | null }[];
  payments: { id: string; eventCode: string | null; planCode: string; amountCents: number; status: string; createdAt: string; paidAt: string | null; withOffer: boolean }[];
}

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const money = (cents: number): string => reais.format(cents / 100).replace(/\u00a0/g, " ");

/** "5565999990000" → "(65) 99999-0000"; outros países ficam com "+" e os dígitos. */
export function phoneBR(p: string | null | undefined): string {
  if (!p) return "—";
  const m = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(p);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : `+${p}`;
}

export const WA_TEXT: Record<WaState, { label: string; tone: Tone }> = {
  confirmado: { label: "Confirmado", tone: "ok" }, saiu: { label: "Pediu SAIR", tone: "bad" }, nao: { label: "Não confirmou", tone: "mute" },
};
export const OFFER_TONE: Record<OfferState, Tone> = { ativa: "ok", usada: "info", vencida: "mute" };
const OFFER_KIND: Record<CrmOffer["kind"], string> = { boas_vindas: "Presente de boas-vindas (72 h)", limite: "Limite do grátis", proximo: "Desconto do próximo evento" };
export const offerKind = (k: string): string => OFFER_KIND[k as CrmOffer["kind"]] ?? k;
export function offerText(o: CrmOffer | null, now?: Date): string {
  if (!o) return "—";
  return o.state === "ativa" ? `${o.percent}% até ${relWhen(o.expiresAt, now)}` : `${o.percent}% ${o.state === "usada" ? "usado" : "vencido"}`;
}

/** Mensagens da régua (host_outbox.kind). Tipos novos aparecem com o código até ganharem nome aqui. */
export const MESSAGE_KIND: Record<string, string> = {
  pedido_1h: "Pagamento não concluído (1 h)", pedido_24h: "Pagamento não concluído (24 h)", ativ_criado: "Câmera pronta",
  ativ_3d: "Faltam 3 dias", ativ_vespera: "Véspera da festa", ativ_limite: "Limite do grátis (20%)",
  oferta_presente: "Oferta: presente do grátis (R$ 19,90)", revelou: "Álbum revelou",
  oferta_proximo: "Oferta: 15% no próximo evento",
};
export const messageKind = (k: string | null | undefined): string => (k ? MESSAGE_KIND[k] ?? k : "—");
export const MESSAGE_STATUS: Record<string, { label: string; tone: Tone }> = {
  enviado: { label: "Enviada", tone: "ok" }, pendente: { label: "Na fila", tone: "wait" }, cancelado: { label: "Cancelada", tone: "mute" },
  revogado: { label: "Sem permissão", tone: "mute" }, falhou: { label: "Falhou", tone: "bad" },
};
export const PAYMENT_STATUS: Record<string, { label: string; tone: Tone }> = {
  pago: { label: "Pago", tone: "ok" }, criado: { label: "Criado", tone: "wait" }, pendente: { label: "Aguardando", tone: "wait" },
  expirado: { label: "Expirou", tone: "mute" }, cancelado: { label: "Cancelado", tone: "mute" }, falhou: { label: "Falhou", tone: "bad" },
  estornado: { label: "Estornado", tone: "bad" }, em_disputa: { label: "Em disputa", tone: "bad" }, perdido: { label: "Perdido", tone: "bad" },
};
export const planText = (e: { planName: string | null; planCode: string; source: string }): string =>
  e.source === "gratis" ? "Grátis" : `${e.planName ?? e.planCode}${e.source === "cortesia" || e.source === "codigo" ? " (cortesia)" : ""}`;

export interface CrmRow {
  id: string; name: string; email: string; event: string; eventWhen: string; plan: string; planTone: Tone;
  wa: { label: string; tone: Tone }; phone: string; offersOptin: boolean; offer: string; offerTone: Tone; offerKind: string;
  messages: string; lastMessage: string; paid: string;
}
export const crmRows = (items: readonly CrmHostItem[], now?: Date): CrmRow[] =>
  items.map((h) => ({
    id: h.userId, name: h.name ?? "—", email: h.email ?? "—",
    event: h.lastEvent ? `${h.lastEvent.title}${h.eventsCount > 1 ? ` +${h.eventsCount - 1}` : ""}` : "—",
    eventWhen: h.lastEvent ? fullDay(h.lastEvent.startAt) : "—",
    plan: h.lastEvent ? planText(h.lastEvent) : "", planTone: !h.lastEvent || h.lastEvent.source === "gratis" ? "mute" : "info",
    wa: WA_TEXT[h.whatsapp.state], phone: phoneBR(h.whatsapp.phone ?? h.offersOptin.phone),
    offersOptin: h.offersOptin.on,
    offer: offerText(h.offer, now), offerTone: h.offer ? OFFER_TONE[h.offer.state] : "mute", offerKind: h.offer ? offerKind(h.offer.kind) : "",
    messages: h.messages.sent || h.messages.pending ? `${h.messages.sent} enviada${h.messages.sent === 1 ? "" : "s"}${h.messages.pending ? ` · ${h.messages.pending} na fila` : ""}` : "nenhuma",
    lastMessage: h.messages.lastKind ? `${messageKind(h.messages.lastKind)} · ${relWhen(h.messages.lastSentAt, now)}` : "",
    paid: h.payments.paid ? money(h.payments.paidCents) : "—",
  }));
