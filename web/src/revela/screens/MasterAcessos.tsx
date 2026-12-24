/* Acessos (Master): visitas, páginas, origem do tráfego, aparelhos e países. Somente leitura; dados da RPC admin_access_stats. */
import { MCard, MHead, MTable, Seg, Tiles } from "../master-kit";
import { MasterStatePage } from "../master/MasterState";
import { MIN_SALES, PERIODS, PERIOD_LABEL, countryName, mediumLabel, netCents, perVisit, seriesBars, share, weekMeasured, type AccessStats, type EventFunnel, type OriginConversion, type Period, type WeeklyConversion } from "@/lib/master/access-stats";

export const ACESSOS_AREA = "Acessos";
const nf = (n: number) => new Intl.NumberFormat("pt-BR").format(n);

const brl = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100).replace(/\s/g, " ");

/** Eventos criados no período por origem de quem criou (primeiro toque): quantos receberam convidado e quantos pagaram. */
export function ConversaoPorOrigem({ data }: { data: OriginConversion }) {
  return (
    <>
      <TabelaConversao title="Conversão por origem" caption="Eventos criados no período, pela origem da primeira visita de quem criou. Sem equipe e sem testes." rows={data.rows} />
      {data.rowsLast && <TabelaConversao title="Conversão pela última origem" caption="Os mesmos eventos, pela origem da última visita antes de criar (quem conheceu por um canal e voltou por outro)." rows={data.rowsLast} />}
    </>
  );
}

const semana = (iso: string) => { const [, m, d] = iso.slice(0, 10).split("-"); return `${d}/${m}`; };

/** Os números da semana: avisos ligados, ativação, limite, ofertas, conversão e expiração (por semana de criação do evento). */
export function SemanaASemana({ data }: { data: WeeklyConversion }) {
  return (
    <MCard style={{ marginTop: "14px", paddingBottom: "8px" }}>
      <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Semana a semana</h2>
      <p className="rv-caption">Por semana de criação do evento (segunda a domingo). Sem equipe e sem testes. Ofertas: criadas · abertas (pedido iniciado) · pagas.</p>
      <MTable cols=".7fr .6fr 1fr 1fr .7fr 1fr .8fr .9fr" head={["Semana", "Eventos", "Com convidado", "Avisos no WhatsApp", "No limite", "Ofertas", "Pagos", "Pedidos expirados"]}
        empty="Sem eventos no período."
        rows={data.rows.map((r) => ({ key: r.week, cells: [semana(r.week), nf(r.events), `${nf(r.activated)} · ${share(r.activated, r.events)}`,
          `${nf(r.hostsWhatsapp)} de ${nf(r.hosts)}`, nf(r.atLimit), `${nf(r.offersCreated)} · ${nf(r.offersOpened)} · ${nf(r.offersPaid)}`,
          `${nf(r.paid)} · ${share(r.paid, r.events)}`, `${nf(r.ordersExpired)} de ${nf(r.orders)}`] }))} />
    </MCard>
  );
}

/** Onde o evento para entre criar a câmera e pagar. As porcentagens são sempre sobre os eventos criados na semana. */
export function FunilDoEvento({ data }: { data: EventFunnel }) {
  return (
    <MCard style={{ marginTop: "14px", paddingBottom: "8px" }}>
      <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Da câmera criada à compra</h2>
      <p className="rv-caption">Por semana de criação do evento, em % dos eventos criados. Sem equipe e sem testes. Convite, plano e pagamento {data.measuredSince ? `são medidos desde ${semana(data.measuredSince)}` : "ainda não têm medição"}.</p>
      <MTable cols=".7fr .7fr .9fr .9fr .9fr .9fr .9fr .8fr" head={["Semana", "Criados", "Mandou o convite", "1º convidado", "10 convidados", "Viu o plano", "Abriu o pagamento", "Pagou"]}
        empty="Sem eventos no período."
        rows={data.rows.map((r) => {
          const de = (n: number) => `${nf(n)} · ${share(n, r.created)}`;
          const medido = (n: number) => (weekMeasured(r.week, data.measuredSince) ? de(n) : "sem dado");
          return { key: r.week, cells: [semana(r.week), nf(r.created), medido(r.invited), de(r.guest1), de(r.guest10), medido(r.plan), medido(r.checkout), de(r.paid)] };
        })} />
    </MCard>
  );
}

/** Quanto cada plano vendeu e o que sobrou. Abaixo de 25 vendas o aviso lembra que a diferença ainda pode ser acaso. */
export function VendasPorPlano({ data }: { data: EventFunnel }) {
  const total = data.sales.reduce((n, s) => n + s.sold, 0);
  const poucas = data.sales.filter((s) => s.sold >= MIN_SALES).length < 2;
  return (
    <MCard style={{ marginTop: "14px", paddingBottom: "8px" }}>
      <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Vendas por plano</h2>
      <p className="rv-caption">Desde o começo, sem equipe e sem testes. Líquido: valor pago menos estorno e taxa da ValidaPay.</p>
      {poucas && <p className="rv-caption" role="note"><b>Poucas vendas para comparar ({nf(total)} no total; o mínimo é {MIN_SALES} em cada plano).</b> Até lá, não mude preço nem oferta.</p>}
      <MTable cols="1.4fr .6fr .9fr .9fr 1fr" head={["Plano", "Vendas", "Bruto", "Estornos", "Líquido"]} empty="Nenhuma venda ainda."
        rows={data.sales.map((s) => { const liquido = netCents(s); return { key: s.code, cells: [s.plan, nf(s.sold), brl(s.grossCents), brl(s.refundedCents), liquido === null ? "taxa não informada" : brl(liquido)] }; })} />
    </MCard>
  );
}

function TabelaConversao({ title, caption, rows }: { title: string; caption: string; rows: OriginConversion["rows"] }) {
  const data = { rows };
  return (
    <MCard style={{ marginTop: "14px", paddingBottom: "8px" }}>
      <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>{title}</h2>
      <p className="rv-caption">{caption}</p>
      <MTable cols="1.3fr .9fr 1.1fr .6fr .8fr .6fr .8fr" head={["Origem", "Tipo", "Campanha", "Eventos", "Com convidado", "Pagos", "Receita"]}
        empty="Nenhum evento criado no período."
        rows={data.rows.map((r) => ({ key: `${r.source}|${r.medium}|${r.campaign ?? ""}`,
          cells: [r.source, r.medium === "—" ? "—" : mediumLabel(r.medium), r.campaign ?? "—", nf(r.events), `${nf(r.activated)} · ${share(r.activated, r.events)}`, `${nf(r.paid)} · ${share(r.paid, r.events)}`, brl(r.revenueCents)] }))} />
    </MCard>
  );
}

export function MasterAcessosView({ stats, period, conversion, weekly, funnel }: { stats: AccessStats; period: Period; conversion?: OriginConversion | null; weekly?: WeeklyConversion | null; funnel?: EventFunnel | null }) {
  const { totals } = stats;
  const bars = seriesBars(stats.series);
  const entriesTotal = stats.sources.reduce((n, s) => n + s.entries, 0);
  const devTotal = stats.devices.reduce((n, d) => n + d.visitors, 0);
  const ctyTotal = stats.countries.reduce((n, c) => n + c.visitors, 0);
  return (
    <>
      <MHead title={ACESSOS_AREA} caption="Quem chegou ao Revela e de onde veio · sem cookies e sem guardar IP">
        <Seg items={PERIODS.map((p) => ({ label: PERIOD_LABEL[p], href: `/master/acessos?dias=${p}`, on: p === period }))} />
      </MHead>
      <Tiles items={[
        { label: "Visitantes", value: nf(totals.visitors), note: period === 1 ? "pessoas distintas hoje" : "distintas por dia, somadas" },
        { label: "Visualizações", value: nf(totals.views), note: "páginas abertas" },
        { label: "Visitas", value: nf(totals.entries), note: "chegadas ao site" },
        { label: "Páginas por visitante", value: perVisit(totals.views, totals.visitors), note: "média no período" },
      ]} />
      <div className="mgrid2" style={{ gridTemplateColumns: "1.4fr 1fr" }}>
        <MCard>
          <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Visitantes por dia</h2>
          <div className="mmini" style={{ marginTop: "12px" }}>
            <div className="row between"><span>Últimos {Math.min(period, 90)} {Math.min(period, 90) === 1 ? "dia" : "dias"}</span><b>{nf(totals.visitors)}</b></div>
            <div className="bars" role="img" aria-label={`Visitantes por dia nos últimos ${period} dias`}>
              {bars.map((b, i) => <div key={i} title={b.title}><i style={{ height: `${b.height}%` }} className={b.on ? "on" : undefined} /><span>{b.label}</span></div>)}
            </div>
          </div>
        </MCard>
        <MCard style={{ paddingBottom: "8px" }}>
          <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Aparelhos</h2>
          <MTable cols="1.4fr .8fr .6fr" head={["Aparelho", "Visitantes", "%"]} empty="Sem visitas no período."
            rows={stats.devices.map((d) => ({ key: d.device, cells: [d.device[0].toUpperCase() + d.device.slice(1), nf(d.visitors), share(d.visitors, devTotal)] }))} />
        </MCard>
      </div>
      <div className="mgrid2" style={{ marginTop: "14px" }}>
        <MCard style={{ paddingBottom: "8px" }}>
          <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>De onde vêm as visitas</h2>
          <MTable cols="1.5fr 1fr .7fr .6fr" head={["Origem", "Tipo", "Visitas", "%"]} empty="Sem visitas no período."
            rows={stats.sources.map((s) => ({ key: `${s.source}|${s.medium}`, cells: [s.source, mediumLabel(s.medium), nf(s.entries), share(s.entries, entriesTotal)] }))} />
        </MCard>
        <MCard style={{ paddingBottom: "8px" }}>
          <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Sites que enviaram gente</h2>
          <MTable cols="2fr .7fr" head={["Site", "Visitas"]} empty="Nenhum site de origem ainda."
            rows={stats.referrers.map((r) => ({ key: r.host, cells: [r.host, nf(r.entries)] }))} />
        </MCard>
      </div>
      <div className="mgrid2" style={{ marginTop: "14px" }}>
        <MCard style={{ paddingBottom: "8px" }}>
          <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Páginas mais vistas</h2>
          <MTable cols="2fr .7fr .8fr" head={["Página", "Vistas", "Visitantes"]} empty="Sem páginas medidas ainda."
            rows={stats.pages.map((p) => ({ key: p.path, cells: [<code key="c">{p.path}</code>, nf(p.views), nf(p.visitors)] }))} />
        </MCard>
        <MCard style={{ paddingBottom: "8px" }}>
          <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Países</h2>
          <MTable cols="1.6fr .8fr .6fr" head={["País", "Visitantes", "%"]} empty="Sem visitas no período."
            rows={stats.countries.map((c) => ({ key: c.country, cells: [countryName(c.country), nf(c.visitors), share(c.visitors, ctyTotal)] }))} />
        </MCard>
      </div>
      {stats.campaigns.length > 0 && (
        <MCard style={{ marginTop: "14px", paddingBottom: "8px" }}>
          <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Campanhas (UTM)</h2>
          <MTable cols="1.6fr 1.2fr .7fr" head={["Campanha", "Origem", "Visitas"]}
            rows={stats.campaigns.map((c) => ({ key: `${c.campaign}|${c.source}`, cells: [c.campaign, c.source, nf(c.entries)] }))} />
        </MCard>
      )}
      {funnel && <><FunilDoEvento data={funnel} /><VendasPorPlano data={funnel} /></>}
      {weekly && <SemanaASemana data={weekly} />}
      {conversion && <ConversaoPorOrigem data={conversion} />}
      <p className="rv-caption" style={{ marginTop: "14px" }}>
        “Visitantes” são pessoas distintas por dia, somadas no período: sem cookies, o mesmo aparelho em dias diferentes conta de novo. Robôs e quem ativou “Não rastrear” ficam de fora.
      </p>
    </>
  );
}

export function MasterAcessosEstado({ variant }: { variant: "empty" | "error" | "denied" | "loading" }) {
  return <MasterStatePage area={ACESSOS_AREA} variant={variant} cols={4} rows={6} {...(variant === "empty" ? { title: "Ainda sem visitas medidas", text: "A medição começou agora: os números aparecem conforme as pessoas abrem o site." } : {})} />;
}
