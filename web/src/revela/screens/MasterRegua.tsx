/* Régua do WhatsApp (Master, só master): por etapa, quantos receberam, quantos compraram depois e quantos pediram SAIR depois,
   com uma chave liga/desliga. A chave só decide se a etapa entra na fila: nada aqui envia mensagem. Sem `live` (telas de /dev/revela)
   usa dados de exemplo e não tem links. */
import type { CSSProperties } from "react";
import { Ico, MHead, MNote, MasterFrame, rolagemFocavel } from "../master-kit";
import { MASTER_NAV_APP } from "../master-icons";
import { fmt } from "./MasterPessoasKit";
import { relWhen } from "@/app/master/format";
import { money } from "@/lib/master/crm";
import { REGUA_PERIODS, STEP_WHEN, isOffer, pct, reguaHref, stepName, type ReguaData, type ReguaPeriod, type ReguaStep } from "@/lib/master/regua";

const ALL_NAV = MASTER_NAV_APP.map((n) => n.id);
const CAPTION = "Mensagens automáticas de WhatsApp para anfitriões. A chave só liga ou desliga a etapa; quem envia é a fila, uma pessoa a cada 60 a 90 s.";

const step = (kind: string, enabled: boolean, sent: number, hosts: number, bought: number, boughtCents: number, sair: number, pending: number, lastSentAt: string | null): ReguaStep =>
  ({ kind, enabled, changedAt: null, sent, hosts, bought, boughtCents, sair, leftOffers: 0, lastSentAt, pending, cancelled: 0, failed: 0 });
const AGO = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
export const REGUA_REF: ReguaData = {
  days: 30, gatewayOn: true,
  steps: [
    step("ativ_criado", true, 42, 40, 6, 17940, 1, 2, AGO(1)),
    step("oferta_presente", true, 18, 18, 4, 7960, 0, 1, AGO(3)),
    step("ativ_3d", true, 25, 24, 3, 8970, 1, 0, AGO(20)),
    step("ativ_vespera", true, 19, 19, 2, 5980, 0, 3, AGO(26)),
    step("ativ_limite", false, 7, 7, 2, 7180, 0, 0, AGO(70)),
    step("pedido_1h", true, 11, 10, 5, 19950, 0, 0, AGO(5)),
    step("pedido_24h", true, 6, 6, 1, 2990, 1, 0, AGO(30)),
  ],
};

function Switch({ on, label, onClick }: { on: boolean; label: string; onClick?: () => void }) {
  const cls = on ? "rv-toggle rv-toggle--on" : "rv-toggle";
  return onClick
    ? <button type="button" role="switch" aria-checked={on} aria-label={label} className={cls} style={{ border: 0, padding: 0, cursor: "pointer", flex: "none" }} onClick={onClick} />
    : <span className={cls} role="switch" aria-checked={on} aria-label={label} style={{ flex: "none" }} />;
}

function Metric({ label, value, meta, tone }: { label: string; value: string; meta?: string; tone?: "ok" | "bad" }) {
  return (
    <div className="mreg-metric">
      <span className="mreg-metric__label">{label}</span>
      <b className={tone ? `mreg-metric__value mreg-metric__value--${tone}` : "mreg-metric__value"}>{value}</b>
      {meta ? <span className="mreg-metric__meta">{meta}</span> : null}
    </div>
  );
}

function StepCard({ s, index, onToggle }: { s: ReguaStep; index: number; onToggle?: (s: ReguaStep) => void }) {
  const name = stepName(s.kind);
  const queue = [s.pending ? `${fmt(s.pending)} na fila` : null, s.failed ? `${fmt(s.failed)} falharam` : null].filter(Boolean).join(" · ");
  return (
    <section className={s.enabled ? "mcard mreg-step rv-rise" : "mcard mreg-step mreg-step--off rv-rise"} style={{ "--i": Math.min(index, 8) } as CSSProperties}>
      <header className="mreg-step__head">
        <div className="mreg-step__title">
          <h2 className="rv-title" style={{ fontSize: "1.0625rem" }}>{name}</h2>
          <span className={isOffer(s.kind) ? "st st--info" : "st st--mute"}>{isOffer(s.kind) ? "Oferta" : "Aviso"}</span>
          {!s.enabled ? <span className="st st--bad">Desligada</span> : null}
        </div>
        <Switch on={s.enabled} label={s.enabled ? `Desligar ${name}` : `Ligar ${name}`} onClick={onToggle ? () => onToggle(s) : undefined} />
      </header>
      {STEP_WHEN[s.kind] ? <p className="rv-caption mreg-step__when">{STEP_WHEN[s.kind]}</p> : null}
      <div className="mreg-metrics">
        <Metric label="Receberam" value={fmt(s.hosts)} meta={s.sent !== s.hosts ? `${fmt(s.sent)} mensagens` : undefined} />
        <Metric label="Compraram" value={fmt(s.bought)} meta={s.bought ? `${pct(s.bought, s.sent)} · ${money(s.boughtCents)}` : pct(s.bought, s.sent)} tone={s.bought ? "ok" : undefined} />
        <Metric label="Pediram SAIR" value={fmt(s.sair)} meta={pct(s.sair, s.sent)} tone={s.sair ? "bad" : undefined} />
      </div>
      <p className="mreg-step__foot">
        <Ico n="clock" />
        <span>{s.lastSentAt ? `Último envio ${relWhen(s.lastSentAt)}` : "Nenhum envio no período"}{queue ? ` · ${queue}` : ""}</span>
      </p>
    </section>
  );
}

export interface MasterReguaViewProps { data?: ReguaData; period?: ReguaPeriod; live?: boolean; onToggle?: (s: ReguaStep) => void; dim?: boolean }

export function MasterReguaView({ data = REGUA_REF, period = "30", live, onToggle }: MasterReguaViewProps) {
  const total = data.steps.reduce((a, s) => ({ sent: a.sent + s.sent, bought: a.bought + s.bought, sair: a.sair + s.sair }), { sent: 0, bought: 0, sair: 0 });
  return (
    <>
      <MHead title="Régua" caption={CAPTION} />
      <div className="row between mfilters" style={{ alignItems: "center", gap: "12px", marginBottom: "14px" }}>
        <div className="row mchips" style={{ gap: "8px", margin: 0 }} {...rolagemFocavel(!!live, "Período")}>
          {REGUA_PERIODS.map((p) => {
            const on = p.key === period;
            return live
              ? <a key={p.key} className={on ? "chip on" : "chip"} href={reguaHref(p.key)} aria-current={on ? "true" : undefined}>{p.label}</a>
              : <span key={p.key} className={on ? "chip on" : "chip"}>{p.label}</span>;
          })}
        </div>
        <p className="rv-caption" style={{ margin: 0 }}>
          {fmt(total.sent)} enviadas · {fmt(total.bought)} compras depois · {fmt(total.sair)} SAIR
        </p>
      </div>
      {!data.gatewayOn ? <MNote>Os avisos de WhatsApp estão desligados em Configurações. Nenhuma etapa sai enquanto estiverem desligados.</MNote> : null}
      <div className="mreg-grid">
        {data.steps.map((s, i) => <StepCard key={s.kind} s={s} index={i} onToggle={onToggle} />)}
      </div>
      <MNote icon="shield" style={{ marginTop: "16px" }}>
        Comprou depois: pagamento pago do mesmo evento depois da mensagem. Pediu SAIR: desligou os avisos do WhatsApp depois da mensagem.
        Contas e eventos de teste ficam de fora.
      </MNote>
    </>
  );
}

/** Tela de /dev/revela com dados de exemplo. */
export function MasterRegua() {
  return (
    <MasterFrame current="regua" visible={ALL_NAV}>
      <MasterReguaView />
    </MasterFrame>
  );
}
