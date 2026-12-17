/* Tela Régua do Master: tipos da RPC admin_regua, nomes e descrição de cada etapa, períodos e as contas da tela.
   A chave liga/desliga só decide se a etapa entra na fila; quem envia é sempre a fila do gateway, no ritmo de sempre. */
import { messageKind } from "./crm";

export interface ReguaStep {
  kind: string; enabled: boolean; changedAt: string | null;
  sent: number; hosts: number; bought: number; boughtCents: number; sair: number; leftOffers: number;
  lastSentAt: string | null; pending: number; cancelled: number; failed: number;
}
export interface ReguaData { days: number | null; gatewayOn: boolean; steps: ReguaStep[] }

export const REGUA_PERIODS = [
  { key: "7", label: "7 dias", days: 7 },
  { key: "30", label: "30 dias", days: 30 },
  { key: "tudo", label: "Desde o começo", days: null },
] as const;
export type ReguaPeriod = (typeof REGUA_PERIODS)[number]["key"];
export const validPeriod = (v: string | undefined): ReguaPeriod => (REGUA_PERIODS.some((p) => p.key === v) ? (v as ReguaPeriod) : "30");
export const periodDays = (p: ReguaPeriod): number | null => REGUA_PERIODS.find((x) => x.key === p)!.days;
export const reguaHref = (p: ReguaPeriod): string => (p === "30" ? "/master/regua" : `/master/regua?d=${p}`);

/** Quando cada etapa sai (texto curto da tela). Etapa nova sem texto aqui mostra só o nome. */
export const STEP_WHEN: Record<string, string> = {
  ativ_criado: "Logo depois de criar um evento grátis: a câmera está pronta.",
  oferta_presente: "10 min depois do presente de boas-vindas, só para quem aceitou ofertas. Das 9h às 20h.",
  ativ_3d: "Três dias antes da festa, para quem está no grátis.",
  ativ_vespera: "Na véspera da festa. Leva o presente quando ele ainda vale.",
  ativ_limite: "Quando o evento grátis chega perto do limite, com 20% de desconto.",
  pedido_1h: "Pagamento começado e não concluído, 1 hora depois.",
  pedido_24h: "Pagamento começado e não concluído, 24 horas depois.",
};
export const isOffer = (kind: string): boolean => kind.startsWith("oferta_") || kind === "ativ_limite";
export const stepName = (kind: string): string => messageKind(kind);

export const pct = (n: number, of: number): string => (of > 0 ? `${Math.round((n / of) * 100)}%` : "—");

export const REGUA_REASON = { min: 10, max: 500 };
export const toggleText = (kind: string, next: boolean) => next
  ? { title: `Ligar "${stepName(kind)}"?`, body: "Mensagens novas desta etapa voltam a entrar na fila e saem no ritmo de sempre (uma pessoa a cada 60 a 90 s). As que foram canceladas enquanto estava desligada não voltam.", confirm: "Ligar etapa", busy: "Ligando…", tone: "primary" as const }
  : { title: `Desligar "${stepName(kind)}"?`, body: "Nada novo desta etapa entra na fila, e as mensagens dela que estão esperando são canceladas agora. Nada é enviado. Dá para ligar de novo depois.", confirm: "Desligar etapa", busy: "Desligando…", tone: "danger" as const };
