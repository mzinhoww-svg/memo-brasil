import { supabaseConfig } from "@/lib/supabase/env";
import { timedFetch } from "@/lib/supabase/timed-fetch";
import type { PaymentsEnv, PublicSettings } from "./types";

const strOrNull = (v: unknown): string | null => (typeof v === "string" ? v : null);

export const EMPTY_PUBLIC_SETTINGS: PublicSettings = { supportEmail: null, supportPhone: null, companyLegalName: null, companyCnpj: null, paymentsEnv: "desligado", capacityGracePct: 0 };

/** Resposta crua de `get_public_settings()` (snake_case) para o formato do app. Compartilhada com `getPublicSettings` (api.ts). */
export function parsePublicSettings(s: Record<string, unknown> | null | undefined): PublicSettings {
  const r = s ?? {};
  const env = r.payments_env;
  return {
    supportEmail: strOrNull(r.support_email),
    supportPhone: strOrNull(r.support_phone),
    companyLegalName: strOrNull(r.company_legal_name),
    companyCnpj: strOrNull(r.company_cnpj),
    paymentsEnv: env === "sandbox" || env === "production" ? (env as PaymentsEnv) : "desligado",
    capacityGracePct: typeof r.capacity_grace_pct === "number" ? r.capacity_grace_pct : Number(r.capacity_grace_pct ?? 0) || 0,
  };
}

/**
 * Configurações públicas (contato, razão social, CNPJ) direto pela API REST do banco, sem o SDK do Supabase: o rodapé da
 * home é a única coisa da página que precisa do banco, e não vale baixar ~60 KB de cliente só para ele. Mesma RPC e mesma
 * chave pública de `getPublicSettings` (e do catálogo de preços em `marketing/pricing.ts`). Fora da nuvem, vazio.
 */
export async function fetchPublicSettings(fetchImpl: typeof fetch = timedFetch()): Promise<PublicSettings> {
  const cfg = supabaseConfig();
  if (process.env.NEXT_PUBLIC_MM_BACKEND !== "supabase" || !cfg) return EMPTY_PUBLIC_SETTINGS;
  const res = await fetchImpl(`${cfg.url}/rest/v1/rpc/get_public_settings`, {
    method: "POST",
    headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json" },
    body: "{}",
  });
  if (!res.ok) throw new Error(`get_public_settings: ${res.status}`);
  return parsePublicSettings((await res.json()) as Record<string, unknown> | null);
}
