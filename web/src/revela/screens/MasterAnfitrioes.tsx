/* CRM dos anfitriões (Master, só leitura): lista com WhatsApp, caixa de ofertas, desconto, mensagens da régua e pagamentos; e a ficha
   de um anfitrião. Mesmas peças do resto do console. Sem `live` (telas de /dev/revela) usa os dados de exemplo e não tem links.
   Nenhum botão aqui envia mensagem: envio continua só pela fila do gateway, no ritmo de sempre. */
import type { ReactNode } from "react";
import { Ico, MCard, MHead, MNote, MTable, MasterFrame, type MRow } from "../master-kit";
import { LinkFicha, TituloFicha, VoltarLista } from "../master/ficha";
import { MASTER_NAV_APP } from "../master-icons";
import { Status, fmt, pageWindow } from "./MasterPessoasKit";
import { fullDay, relWhen } from "@/app/master/format";
import {
  CRM_FILTERS, CRM_FILTER_LABEL, CRM_PER_PAGE, MESSAGE_STATUS, OFFER_TONE, PAYMENT_STATUS, WA_TEXT, messageKind, money, offerKind, offerText, phoneBR, planText,
  type CrmFilter, type CrmHostDetail, type CrmRow, type CrmSummary,
} from "@/lib/master/crm";

export interface CrmQuery { f?: CrmFilter; q?: string }
export const crmHref = (query: CrmQuery = {}, page = 1): string => {
  const p = new URLSearchParams();
  if (query.f) p.set("f", query.f);
  if (query.q) p.set("q", query.q);
  if (page > 1) p.set("p", String(page));
  const s = p.toString();
  return `/master/anfitrioes${s ? `?${s}` : ""}`;
};

/** Telas de /dev/revela: o menu real do master (com Anfitriões), não o do desenho. */
const ALL_NAV = MASTER_NAV_APP.map((n) => n.id);

const CAPTION = "Quem criou evento: WhatsApp, ofertas, descontos, mensagens e pagamentos. Só leitura.";

// ---------------------------------------------------------------- dados de exemplo (telas de /dev/revela)
export const CRM_REF_ROWS: CrmRow[] = [
  { id: "u1", name: "Ana Ribeiro", email: "ana.ribeiro@email.com", event: "Casamento Ana & Leo", eventWhen: "20 dez 2026", plan: "Grátis", planTone: "mute",
    wa: WA_TEXT.confirmado, phone: "(65) 99911-5757", offersOptin: true, offer: "20% até 19 dez 21:10", offerTone: "ok", offerKind: "Presente de boas-vindas (72 h)",
    messages: "1 enviada", lastMessage: "Câmera pronta · ontem 21:12", paid: "—" },
  { id: "u2", name: "Bruno Costa", email: "bruno.costa@email.com", event: "Aniversário 30 do Bruno", eventWhen: "18 dez 2026", plan: "Até 150 convidados", planTone: "info",
    wa: WA_TEXT.confirmado, phone: "(65) 98822-1010", offersOptin: false, offer: "20% usado", offerTone: "info", offerKind: "Presente de boas-vindas (72 h)",
    messages: "2 enviadas", lastMessage: "Faltam 3 dias · hoje 09:30", paid: "R$ 19,90" },
  { id: "u3", name: "Carla Mendes", email: "carla.m@email.com", event: "Formatura Direito +1", eventWhen: "12 dez 2026", plan: "Grátis", planTone: "mute",
    wa: WA_TEXT.saiu, phone: "—", offersOptin: false, offer: "20% vencido", offerTone: "mute", offerKind: "Limite do grátis",
    messages: "3 enviadas", lastMessage: "Limite do grátis (20%) · 13 dez 22:41", paid: "—" },
  { id: "u4", name: "Daniel Rocha", email: "daniel.rocha@email.com", event: "Chá revelação", eventWhen: "03 jan 2027", plan: "Grátis", planTone: "mute",
    wa: WA_TEXT.nao, phone: "—", offersOptin: false, offer: "—", offerTone: "mute", offerKind: "",
    messages: "nenhuma", lastMessage: "", paid: "—" },
  { id: "u5", name: "Eduarda Lima", email: "duda.lima@email.com", event: "Casamento Duda & Rafa", eventWhen: "09 jan 2027", plan: "Até 300 convidados", planTone: "info",
    wa: WA_TEXT.confirmado, phone: "(11) 97777-2020", offersOptin: true, offer: "—", offerTone: "mute", offerKind: "",
    messages: "1 enviada · 1 na fila", lastMessage: "Câmera pronta · 15 dez 18:02", paid: "R$ 53,90" },
];
export const CRM_REF_SUMMARY: CrmSummary = { total: 5, whatsapp: 3, sem_whatsapp: 1, saiu: 1, ofertas: 2, oferta_ativa: 1, pagantes: 2, gratis: 3 };

// ---------------------------------------------------------------- lista
function Filters({ summary, query, live }: { summary: CrmSummary; query?: CrmQuery; live?: boolean }) {
  const items: { label: string; n: number; key?: CrmFilter }[] = [{ label: "Todos", n: summary.total }, ...CRM_FILTERS.map((k) => ({ label: CRM_FILTER_LABEL[k], n: summary[k], key: k }))];
  return (
    <div className="row mchips" style={{ gap: "8px", margin: 0, flexWrap: "wrap" }}>
      {items.map((c) => {
        const on = (query?.f ?? undefined) === c.key;
        return live
          ? <a key={c.label} className={on ? "chip on" : "chip"} href={crmHref({ f: c.key, q: query?.q })} aria-current={on ? "true" : undefined}>{c.label} <b className="chip-n">{fmt(c.n)}</b></a>
          : <span key={c.label} className={on ? "chip on" : "chip"}>{c.label} <b className="chip-n">{fmt(c.n)}</b></span>;
      })}
    </div>
  );
}

function Search({ query, live }: { query?: CrmQuery; live?: boolean }) {
  const input = (
    <label className="msearch" style={{ width: "100%", maxWidth: "360px", height: "36px" }}>
      <Ico n="search" />
      <input key={query?.q ?? ""} type="search" enterKeyHint="search" name={live ? "q" : undefined} defaultValue={query?.q ?? ""} placeholder="Nome, e-mail, telefone ou evento" aria-label="Buscar anfitrião" maxLength={80} />
    </label>
  );
  return live ? (
    <form method="get" action="/master/anfitrioes" role="search" style={{ display: "contents" }}>
      {query?.f ? <input type="hidden" name="f" value={query.f} /> : null}
      {input}
    </form>
  ) : input;
}

function CrmPager({ page, total, query, live }: { page: number; total: number; query?: CrmQuery; live?: boolean }) {
  const pages = Math.max(1, Math.ceil(total / CRM_PER_PAGE));
  const from = total === 0 ? 0 : (page - 1) * CRM_PER_PAGE + 1;
  const to = Math.min(total, page * CRM_PER_PAGE);
  const link = (n: number) => (live ? <a key={n} href={crmHref(query, n)}>{n}</a> : <span key={n}>{n}</span>);
  return (
    <div className="mpager" style={live ? { position: "static", marginTop: "16px" } : undefined}>
      <span>{`${fmt(from)}–${fmt(to)} de ${fmt(total)} · ${CRM_PER_PAGE} por página`}</span>
      <div>
        {page > 1 && live ? <a href={crmHref(query, page - 1)} aria-label="Página anterior"><Ico n="back" /></a> : <Ico n="back" />}
        {pageWindow(page, pages).map((n, i) => (n === "…" ? <span key={`e${i}`}>…</span> : n === page ? <b key={n} aria-current="page">{n}</b> : link(n)))}
        {page < pages && live ? <a href={crmHref(query, page + 1)} aria-label="Próxima página"><Ico n="chevron" /></a> : <Ico n="chevron" />}
      </div>
    </div>
  );
}

export interface AnfitrioesViewProps { rows?: CrmRow[]; summary?: CrmSummary; total?: number; page?: number; query?: CrmQuery; live?: boolean; state?: "empty" | "error" }

export function MasterAnfitrioesView({ rows = CRM_REF_ROWS, summary = CRM_REF_SUMMARY, total = 5, page = 1, query, live, state }: AnfitrioesViewProps) {
  const two = (a: ReactNode, b: ReactNode) => <span className="stack" style={{ gap: "2px" }}><span>{a}</span><small className="rv-caption">{b}</small></span>;
  const table: MRow[] = rows.map((r) => ({
    key: r.id,
    cells: [
      two(live ? <LinkFicha className="app-link" href={`/master/anfitrioes/${encodeURIComponent(r.id)}`} titulo={r.name} /> : r.name, r.email),
      two(r.event, r.plan ? `${r.eventWhen} · ${r.plan}` : r.eventWhen),
      two(<Status tone={r.wa.tone}>{r.wa.label}</Status>, r.phone),
      r.offersOptin ? <Status key="o" tone="ok">Sim</Status> : <Status key="o" tone="mute">Não</Status>,
      r.offerKind ? two(<Status tone={r.offerTone}>{r.offer}</Status>, r.offerKind) : "—",
      r.lastMessage ? two(r.messages, r.lastMessage) : r.messages,
      r.paid,
      live ? <LinkFicha href={`/master/anfitrioes/${encodeURIComponent(r.id)}`} titulo={r.name} aria-label={`Abrir a ficha de ${r.name}`}><Ico n="chevron" /></LinkFicha> : <Ico n="chevron" />,
    ],
  }));
  return (
    <>
      <MHead title="Anfitriões" caption={CAPTION} />
      <div className="row between mfilters" style={{ alignItems: "flex-start", gap: "12px", marginBottom: "14px" }}>
        <Filters summary={summary} query={query} live={live} />
        <div className="row" style={{ gap: "8px" }}>
          <Search query={query} live={live} />
          {live && (query?.q || query?.f) ? <a className="mclear" href={crmHref()}>Limpar</a> : null}
        </div>
      </div>
      {state === "error"
        ? <MNote>Não foi possível carregar os anfitriões agora. Nada foi alterado.</MNote>
        : (
          <>
            <MTable cols="1.3fr 1.55fr 1fr .5fr 1.25fr 1.35fr .6fr .2fr"
              head={["Anfitrião", "Último evento e plano", "WhatsApp", "Ofertas", "Desconto", "Mensagens da régua", "Pago", ""]}
              rows={table} empty={query?.q || query?.f ? "Nenhum anfitrião neste filtro. Troque o filtro ou limpe a busca." : "Ninguém criou evento ainda."} />
            <CrmPager page={page} total={total} query={query} live={live} />
          </>
        )}
      <MNote icon="shield" style={{ marginTop: "14px" }}>
        Só leitura. Telefone e e-mail são dados pessoais: esta tela é só do master. Mensagens saem apenas pela fila do WhatsApp, uma pessoa a cada 60 a 90 segundos.
      </MNote>
    </>
  );
}
export function MasterAnfitrioes(props: AnfitrioesViewProps = {}) {
  return <MasterFrame current="anfitrioes" visible={ALL_NAV}><MasterAnfitrioesView {...props} /></MasterFrame>;
}

// ---------------------------------------------------------------- ficha
const iso = (d: number) => new Date(Date.UTC(2026, 11, 17, 15, 0) + d * 3_600_000).toISOString();
export const CRM_REF_DETAIL: CrmHostDetail = {
  userId: "u1", name: "Ana Ribeiro", email: "ana.ribeiro@email.com", provider: "google", accountAt: iso(-26), lastSignInAt: iso(-2), deletionRequested: false,
  whatsapp: { state: "confirmado", phone: "5565999115757", optinAt: iso(-26), revokedAt: null },
  offersOptin: { on: true, phone: "5565999115757", at: iso(-26), revokedAt: null },
  events: [
    { id: "e1", code: "K7M2QX9P", title: "Casamento Ana & Leo", isTest: false, createdAt: iso(-26), startAt: iso(80), endAt: iso(88), active: true, planCode: "gratis", planName: "Grátis", source: "gratis", guests: 6,
      offer: { kind: "boas_vindas", percent: 20, createdAt: iso(-26), expiresAt: iso(46), redeemedAt: null, state: "ativa" } },
  ],
  messages: [
    { kind: "ativ_criado", status: "enviado", eventCode: "K7M2QX9P", eventTitle: "Casamento Ana & Leo", sendAfter: iso(-26), sentAt: iso(-26), attempts: 1, error: null },
    { kind: "ativ_3d", status: "pendente", eventCode: "K7M2QX9P", eventTitle: "Casamento Ana & Leo", sendAfter: iso(8), sentAt: null, attempts: 0, error: null },
  ],
  payments: [],
};

const PROVIDER: Record<string, string> = { google: "Google", email: "E-mail", phone: "WhatsApp", anonymous: "Convidado" };

export function MasterAnfitriaoView({ host = CRM_REF_DETAIL, live, now }: { host?: CrmHostDetail; live?: boolean; now?: Date }) {
  const wa = WA_TEXT[host.whatsapp.state];
  const events: MRow[] = host.events.map((e) => ({
    key: e.id,
    cells: [
      <span key="t" className="stack" style={{ gap: "2px" }}>
        <span>{live ? <LinkFicha className="app-link" href={`/master/eventos/${encodeURIComponent(e.id)}`} titulo={e.title} /> : e.title}{e.isTest ? <> <Status tone="mute">teste</Status></> : null}</span>
        <small className="rv-caption"><code>{e.code}</code> · {fullDay(e.startAt)}{e.active ? " · no ar" : ""}</small>
      </span>,
      <Status key="p" tone={e.source === "gratis" ? "mute" : "info"}>{planText(e)}</Status>,
      fmt(e.guests),
      e.offer ? <span key="o" className="stack" style={{ gap: "2px" }}><Status tone={OFFER_TONE[e.offer.state]}>{offerText(e.offer, now)}</Status><small className="rv-caption">{offerKind(e.offer.kind)}</small></span> : "—",
    ],
  }));
  const messages: MRow[] = host.messages.map((m, i) => {
    const st = MESSAGE_STATUS[m.status] ?? { label: m.status, tone: "mute" as const };
    return {
      key: `${m.kind}-${m.eventCode}-${i}`,
      cells: [messageKind(m.kind), m.eventTitle, <Status key="s" tone={st.tone}>{st.label}</Status>, relWhen(m.sentAt ?? m.sendAfter, now), m.error ?? ""],
    };
  });
  const payments: MRow[] = host.payments.map((p) => {
    const st = PAYMENT_STATUS[p.status] ?? { label: p.status, tone: "mute" as const };
    return { key: p.id, cells: [relWhen(p.paidAt ?? p.createdAt, now), p.eventCode ? <code key="c">{p.eventCode}</code> : "—", p.planCode, `${money(p.amountCents)}${p.withOffer ? " (com desconto)" : ""}`, <Status key="s" tone={st.tone}>{st.label}</Status>] };
  });
  return (
    <>
      <MHead title={live ? <TituloFicha id={host.userId}>{host.name ?? "Anfitrião"}</TituloFicha> : host.name ?? "Anfitrião"} caption={`${host.email ?? "sem e-mail"} · entrou com ${PROVIDER[host.provider] ?? host.provider} · conta desde ${fullDay(host.accountAt)}`}>
        {live ? <VoltarLista href="/master/anfitrioes"><Ico n="back" />Anfitriões</VoltarLista> : <span className="rv-btn rv-btn--sm"><Ico n="back" />Anfitriões</span>}
      </MHead>
      {host.deletionRequested && <MNote style={{ marginBottom: "14px" }}>Esta pessoa pediu a exclusão da conta (LGPD). Não ofereça nada até o pedido ser processado.</MNote>}
      <div className="mgrid3">
        <MCard>
          <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>WhatsApp</h2>
          <div className="kv">
            <div><span>Situação</span><b><Status tone={wa.tone}>{wa.label}</Status></b></div>
            <div><span>Número</span><b>{phoneBR(host.whatsapp.phone)}</b></div>
            <div><span>{host.whatsapp.state === "saiu" ? "Saiu em" : "Confirmou em"}</span><b>{relWhen(host.whatsapp.state === "saiu" ? host.whatsapp.revokedAt : host.whatsapp.optinAt, now)}</b></div>
          </div>
        </MCard>
        <MCard index={1}>
          <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Ofertas</h2>
          <div className="kv">
            <div><span>Caixa de ofertas</span><b>{host.offersOptin.on ? <Status tone="ok">Marcada</Status> : host.offersOptin.revokedAt ? <Status tone="bad">Desmarcou</Status> : <Status tone="mute">Não marcou</Status>}</b></div>
            <div><span>Número</span><b>{phoneBR(host.offersOptin.phone)}</b></div>
            <div><span>{host.offersOptin.on ? "Desde" : "Desmarcou em"}</span><b>{relWhen(host.offersOptin.on ? host.offersOptin.at : host.offersOptin.revokedAt, now)}</b></div>
          </div>
        </MCard>
        <MCard index={2}>
          <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Resumo</h2>
          <div className="kv">
            <div><span>Eventos</span><b>{fmt(host.events.length)}</b></div>
            <div><span>Mensagens</span><b>{((n) => `${fmt(n)} enviada${n === 1 ? "" : "s"}`)(host.messages.filter((m) => m.status === "enviado").length)}</b></div>
            <div><span>Pago</span><b>{money(host.payments.filter((p) => p.status === "pago").reduce((s, p) => s + p.amountCents, 0))}</b></div>
          </div>
        </MCard>
      </div>
      <MCard index={3} style={{ marginTop: "14px", paddingBottom: "8px" }}>
        <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Eventos, plano e desconto</h2>
        <MTable cols="1.6fr 1fr .5fr 1.2fr" head={["Evento", "Plano", "Convidados", "Desconto"]} rows={events} empty="Nenhum evento." />
      </MCard>
      <MCard index={4} style={{ marginTop: "14px", paddingBottom: "8px" }}>
        <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Mensagens da régua</h2>
        <MTable cols="1.3fr 1.3fr .7fr .9fr 1fr" head={["Mensagem", "Evento", "Situação", "Quando", "Erro"]} rows={messages} empty="Nenhuma mensagem para esta pessoa." />
      </MCard>
      <MCard index={5} style={{ marginTop: "14px", paddingBottom: "8px" }}>
        <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Pagamentos</h2>
        <MTable cols=".9fr .8fr .9fr 1fr .7fr" head={["Quando", "Evento", "Plano", "Valor", "Situação"]} rows={payments} empty="Nenhum pagamento." />
      </MCard>
    </>
  );
}
export function MasterAnfitriao() {
  return <MasterFrame current="anfitrioes" visible={ALL_NAV}><MasterAnfitriaoView now={new Date(Date.UTC(2026, 11, 17, 15, 0))} /></MasterFrame>;
}
