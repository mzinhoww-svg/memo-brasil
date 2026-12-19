import { MasterState, MasterStatePage } from "@/revela/master";
import { BtnLink, MHead } from "@/revela/master-kit";
import { EVENT_PHOTOS_PAGE, EVENT_PHOTOS_URL_TTL_S, pageCount, pageOf, pairSigned, pathsToSign, STATUS_LABEL, type EventPhotosPage } from "@/lib/master/event-photos";
import { requireRole, rpc, when } from "../../../data";
import { nf } from "../../../format";
import { FotosGaleria, type GaleriaFoto } from "./FotosGaleria";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUCKET = "event-photos";

/** Fotos de uma festa para o master: todas as que chegaram (inclusive ocultas e removidas pela moderação), antes ou depois
 *  da revelação. Support e auditor não veem fotografias. O banco confere o papel, libera a assinatura no Storage e registra a abertura. */
export async function FotosConteudo({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string }> }) {
  const gate = await requireRole("eventos");
  if ("denied" in gate) return gate.denied;
  const { sb, role } = gate;
  const { id } = await params;
  const page = pageOf((await searchParams).p);
  const back = <BtnLink href={UUID.test(id) ? `/master/eventos/${id}` : "/master/eventos"} icon="back">Voltar</BtnLink>;
  if (role !== "master") {
    return (
      <>
        <MHead title="Fotos da festa">{back}</MHead>
        <MasterState variant="denied" title="Só o master vê as fotos" text="Fotos são dado pessoal dos convidados." />
      </>
    );
  }
  const notFound = (
    <>
      <MHead title="Fotos da festa" caption="—">{back}</MHead>
      <MasterState variant="empty" title="Evento não encontrado" text="Ele pode ter sido excluído. Volte para a lista de eventos." />
    </>
  );
  if (!UUID.test(id)) return notFound;
  const r = await rpc<EventPhotosPage>(sb, "admin_event_photos", { p_event: id, p_limit: EVENT_PHOTOS_PAGE, p_offset: (page - 1) * EVENT_PHOTOS_PAGE });
  if (r.state === "denied") return <MasterStatePage area="Eventos" variant="denied" />;
  if (r.state === "error") return /invalid/.test(r.message) ? notFound : <MasterStatePage area="Eventos" variant="error" />;
  const d = r.data;

  let signed: Record<string, { thumb: string; full: string }> = {};
  if (d.photos.length) {
    const s = await sb.storage.from(BUCKET).createSignedUrls(pathsToSign(d.photos), EVENT_PHOTOS_URL_TTL_S);
    if (!s.error && s.data) signed = pairSigned(d.photos, s.data);
  }
  const fotos: GaleriaFoto[] = d.photos.map((p) => ({
    id: p.id,
    thumb: signed[p.id]?.thumb ?? null,
    full: signed[p.id]?.full ?? null,
    author: p.author,
    when: when(p.capturedAt ?? p.createdAt),
    moment: p.moment,
    caption: p.caption,
    status: p.status === "visivel" ? null : STATUS_LABEL[p.status],
    reports: p.reports,
  }));

  const pages = pageCount(d.total);
  const extra = [d.counts.oculta ? `${nf(d.counts.oculta)} oculta${d.counts.oculta === 1 ? "" : "s"}` : null,
    d.counts.removida ? `${nf(d.counts.removida)} removida${d.counts.removida === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ");
  const caption = [
    `${nf(d.total)} ${d.total === 1 ? "foto" : "fotos"}`,
    extra || null,
    d.event.revealedAt ? `revelado em ${when(d.event.revealedAt)}` : "ainda não revelado",
    d.event.deletedAt ? "evento excluído" : null,
  ].filter(Boolean).join(" · ");
  const href = (p: number) => `/master/eventos/${d.event.id}/fotos${p > 1 ? `?p=${p}` : ""}`;

  return (
    <>
      <MHead title={`Fotos · ${d.event.title}`} caption={caption}>{back}</MHead>
      {d.total === 0
        ? <MasterState variant="empty" title="Nenhuma foto ainda" text="Quando os convidados enviarem fotos, elas aparecem aqui." />
        : <FotosGaleria fotos={fotos} />}
      {pages > 1 && (
        <nav className="mfotos-pag" aria-label="Páginas de fotos">
          {page > 1 ? <BtnLink href={href(page - 1)} icon="back">Anteriores</BtnLink> : <span />}
          <span className="rv-caption">Página {nf(page)} de {nf(pages)}</span>
          {page < pages ? <BtnLink href={href(page + 1)}>Próximas</BtnLink> : <span />}
        </nav>
      )}
    </>
  );
}
