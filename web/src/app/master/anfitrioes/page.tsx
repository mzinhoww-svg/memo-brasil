import { requireRole, rpc } from "../data";
import { pageNumber } from "../pagination";
import { MasterStatePage } from "@/revela/master";
import { MasterAnfitrioesView } from "@/revela/screens/MasterAnfitrioes";
import { CRM_PER_PAGE, crmRows, validCrmFilter, type CrmHostItem, type CrmSummary } from "@/lib/master/crm";

/** CRM dos anfitriões (só leitura, só master): quem criou evento, WhatsApp confirmado, caixa de ofertas, desconto, régua e pagamentos.
 *  A RPC admin_crm_hosts nega com MM004 quem não é master; a página não envia nada. */
export default async function Anfitrioes({ searchParams }: { searchParams: Promise<{ q?: string; p?: string; f?: string }> }) {
  const gate = await requireRole("anfitrioes");
  if ("denied" in gate) return gate.denied;
  const sp = await searchParams;
  const page = pageNumber(sp.p);
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const f = validCrmFilter(sp.f);
  const res = await rpc<{ total: number; summary: CrmSummary; items: CrmHostItem[] }>(gate.sb, "admin_crm_hosts", {
    p_limit: CRM_PER_PAGE, p_offset: (page - 1) * CRM_PER_PAGE, p_search: q ?? null, p_filter: f ?? null,
  });
  if (res.state === "denied") return <MasterStatePage area="Anfitriões" variant="denied" cols={8} />;
  if (res.state === "error") return <MasterStatePage area="Anfitriões" variant="error" cols={8} />;
  return <MasterAnfitrioesView live rows={crmRows(res.data.items)} summary={res.data.summary} total={res.data.total} page={page} query={{ f, q }} />;
}
