/** Popup de oferta: o banco decide se aparece e com que números (specs/projects/popup-oferta/architecture.md). Qualquer falha = sem popup. */
import { browserSupabase } from "@/lib/supabase/client";
import { backendMode } from "@/lib/supabase/env";
import type { UpsellOffer } from "./types";

export type UpsellKind = UpsellOffer["kind"];
export type UpsellStep = "visto" | "aceitou" | "ficou";

type Json = Record<string, unknown>;
const objeto = (v: unknown): Json | null => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Json) : null);
const inteiro = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
/** `null` = poses sem limite. */
const poses = (v: unknown): v is number | null => v === null || inteiro(v);

function plano(v: unknown): UpsellOffer["from"] | null {
  const p = objeto(v);
  if (!p || typeof p.code !== "string" || !inteiro(p.amountCents) || !inteiro(p.maxGuests) || !poses(p.maxShots)) return null;
  return { code: p.code, amountCents: p.amountCents, maxGuests: p.maxGuests, maxShots: p.maxShots };
}

/** Só passa o formato combinado: um número errado na tela é pior do que não ter popup. */
function toUpsellOffer(data: unknown, kind: UpsellKind): UpsellOffer | null {
  const r = objeto(data), from = plano(r?.from), to = plano(r?.to);
  if (!r || r.kind !== kind || !from || !to || to.amountCents <= from.amountCents || to.maxGuests <= from.maxGuests || !inteiro(r.laterCents)) return null;
  const listCents = objeto(r.to)?.listCents;
  if (listCents !== undefined && !inteiro(listCents)) return null;
  if (r.gift !== undefined && typeof r.gift !== "boolean") return null;
  if (r.expiresAt !== undefined && (typeof r.expiresAt !== "string" || Number.isNaN(Date.parse(r.expiresAt)))) return null;
  const comum = {
    from, to: { ...to, ...(listCents !== undefined ? { listCents } : {}) }, laterCents: r.laterCents,
    ...(r.gift !== undefined ? { gift: r.gift } : {}), ...(r.expiresAt !== undefined ? { expiresAt: r.expiresAt } : {}),
  };
  if (kind === "antes_de_pagar") return { ...comum, kind };
  const atual = objeto(r.current);
  return atual && inteiro(atual.maxGuests) && poses(atual.maxShots) ? { ...comum, kind, current: { maxGuests: atual.maxGuests, maxShots: atual.maxShots } } : null;
}

/** Mostra o popup neste evento? `null` = não. */
export async function openUpsell(eventId: string, kind: UpsellKind): Promise<UpsellOffer | null> {
  if (backendMode() !== "supabase") return null;
  try {
    const { data, error } = await browserSupabase().rpc("upsell_open", { p_event: eventId, p_kind: kind });
    return error ? null : toUpsellOffer(data, kind);
  } catch {
    return null;
  }
}

/** Avisa o banco do que aconteceu. Não devolve promessa de propósito: ninguém espera por ela, e sair da tela não a cancela. */
export function markUpsell(eventId: string, kind: UpsellKind, step: UpsellStep): void {
  if (backendMode() !== "supabase") return;
  try {
    browserSupabase().rpc("upsell_mark", { p_event: eventId, p_kind: kind, p_step: step }).then(() => undefined, () => undefined);
  } catch { /* só a medição se perde */ }
}
