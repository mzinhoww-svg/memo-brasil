import { requireRole, rpc } from "../data";
import { MasterStatePage } from "@/revela/master";
import { periodDays, validPeriod, type ReguaData } from "@/lib/master/regua";
import { ReguaPanel } from "./ReguaPanel";

/** Régua do WhatsApp (só master): números por etapa e chave liga/desliga. A RPC admin_regua nega com MM004 quem não é master.
 *  Nada aqui envia mensagem: a chave só decide se a etapa entra na fila do gateway. */
export default async function Regua({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const gate = await requireRole("regua");
  if ("denied" in gate) return gate.denied;
  const period = validPeriod((await searchParams).d);
  const res = await rpc<ReguaData>(gate.sb, "admin_regua", { p_days: periodDays(period) });
  if (res.state === "denied") return <MasterStatePage area="Régua" variant="denied" />;
  if (res.state === "error") return <MasterStatePage area="Régua" variant="error" />;
  return <ReguaPanel data={res.data} period={period} />;
}
