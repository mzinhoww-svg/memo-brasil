"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminErrorText } from "@/lib/master/reason";
import { toggleText, type ReguaData, type ReguaPeriod, type ReguaStep } from "@/lib/master/regua";
import { browserSupabase } from "@/lib/supabase/client";
import { FlagSheet } from "@/revela/master/ConfigSheets";
import { MasterReguaView } from "@/revela/screens/MasterRegua";

/** A tela com os números reais. Cada chave abre a folha (o que acontece e motivo) e grava pela RPC admin_regua_set, que audita. */
export function ReguaPanel({ data, period }: { data: ReguaData; period: ReguaPeriod }) {
  const router = useRouter();
  const [sheet, setSheet] = useState<ReguaStep | null>(null);
  const [error, setError] = useState<string | null>(null);
  const close = () => { setSheet(null); setError(null); };
  const m = sheet ? toggleText(sheet.kind, !sheet.enabled) : null;
  return (
    <>
      <MasterReguaView live data={data} period={period} onToggle={(s) => { setError(null); setSheet(s); }} />
      {sheet && m ? (
        <FlagSheet title={m.title} body={m.body} confirmLabel={m.confirm} busyLabel={m.busy} tone={m.tone} error={error} onCancel={close}
          onConfirm={async (reason) => {
            setError(null);
            const { error: e } = await browserSupabase().rpc("admin_regua_set", { p_kind: sheet.kind, p_enabled: !sheet.enabled, p_reason: reason });
            if (e) { setError(adminErrorText(e.code, e.message)); return; }
            close();
            router.refresh();
          }} />
      ) : null}
    </>
  );
}
