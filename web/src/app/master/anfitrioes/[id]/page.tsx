import { notFound } from "next/navigation";
import { requireRole, rpc } from "../../data";
import { MasterStatePage } from "@/revela/master";
import { MasterAnfitriaoView } from "@/revela/screens/MasterAnfitrioes";
import type { CrmHostDetail } from "@/lib/master/crm";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ficha de um anfitrião no CRM (só leitura, só master): eventos com plano e desconto, mensagens da régua e pagamentos. */
export default async function Anfitriao({ params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRole("anfitrioes");
  if ("denied" in gate) return gate.denied;
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const res = await rpc<CrmHostDetail>(gate.sb, "admin_crm_host", { p_user: id });
  if (res.state === "denied") return <MasterStatePage area="Anfitriões" variant="denied" cols={4} />;
  if (res.state === "error") {
    if (/notfound/.test(res.message)) notFound();
    return <MasterStatePage area="Anfitriões" variant="error" cols={4} />;
  }
  return <MasterAnfitriaoView live host={res.data} />;
}
