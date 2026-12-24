"use client";

import { HostWhatsappOptIn } from "@/features/host-whatsapp/HostWhatsappOptIn";
import { UpgradeBanner, limitState } from "@/features/billing/UpgradeBanner";
import { WelcomeOffer } from "@/features/billing/WelcomeOffer";
import { PopupLimite } from "@/features/billing/PopupLimite";
import { validapayCheckoutEnabled } from "@/features/billing/checkout-provider";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { endAt, eventStatus } from "@/domain/event";
import { computeRevealStatus, faseDe } from "@/domain/reveal";
import { moderationQueue, type Photo } from "@/domain/photo";
import { CATEGORY_LABEL } from "@/domain/options";
import { useAdmin } from "@/features/admin/context";
import { useModerationComments } from "@/features/admin/comments";
import { weekdayTime } from "@/features/admin/panel-format";
import { usePlanInfo } from "@/features/admin/PlanInfo";
import { capacityState } from "@/features/billing/capacity";
import { usePhotoUrls } from "@/features/app/hooks";
import { useApp } from "@/features/app/provider";
import { passoSemConvidado } from "@/features/admin/sem-convidado";
import { markStep } from "@/features/billing/steps";
import { inviteUrl } from "@/features/invitations/links";
import { whatsappInvite } from "@/features/invitations/message";
import { siteOrigin } from "@/lib/site";
import { blocoPrincipal, type EtapaPainel } from "@/features/admin/bloco-principal";
import { plural } from "@/lib/plural";
import { PainelFases, type PainelFasesProps } from "@/revela/screens/PainelFases";

const SEM_FOTOS: Photo[] = [];
const nf = (n: number) => n.toLocaleString("pt-BR");

/** Painel inicial (P1 da auditoria): a fase do evento, um próximo passo, o número da fase e os atalhos agrupados por fase. */
export default function VisaoGeral() {
  const router = useRouter();
  const { repos } = useApp();
  const { event, now, photos, participants } = useAdmin();
  const info = usePlanInfo(event.id, event.version);
  const { comments } = useModerationComments(event.id);
  const [invites, setInvites] = useState(0);
  useEffect(() => {
    let live = true;
    void repos.invitations.listByEvent(event.id).then((l) => { if (live) setInvites(l.length); }, () => undefined);
    return () => { live = false; };
  }, [repos, event.id]);

  const live = photos.filter((p) => p.status !== "removida");
  const guests = participants.filter((p) => p.userId !== event.hostId).length;
  const lastHour = live.filter((p) => p.createdAt >= now - 3_600_000).length;
  const reports = moderationQueue(live).filter((p) => p.status === "visivel").length + comments.filter((c) => !c.hidden && c.reports > 0).length;
  const cap = capacityState(guests, event.capacity, info.settings?.capacityGracePct ?? 0);
  const near = info.loaded && cap.near && event.capacity !== null;
  const base = `/painel/${event.id}`;
  const links = 1 + event.tables + invites;
  const moments = event.moments.length;
  const notice = event.notice && (!event.notice.expiresAt || event.notice.expiresAt > now);
  const shotsBy = new Map<string, number>();
  for (const p of live) if (p.authorId && p.authorId !== event.hostId) shotsBy.set(p.authorId, (shotsBy.get(p.authorId) ?? 0) + 1);
  const posesFull = event.shotsPerPerson !== null && [...shotsBy.values()].some((n) => n >= (event.shotsPerPerson as number));

  const recentes = useMemo(() => photos.filter((p) => p.status === "visivel").sort((a, b) => b.createdAt - a.createdAt).slice(0, 8), [photos]);
  const reveal = computeRevealStatus(event, now);
  const cor = faseDe(reveal);
  // antes da revelação a faixa é azul: a imagem nem é pedida
  const urls = usePhotoUrls(cor === "revelada" ? recentes : SEM_FOTOS, "thumb");

  const extra = <>
    <UpgradeBanner eventId={event.id} isFree={info.loaded && (info.current?.isFree ?? true)} guests={guests} capacity={event.capacity}
      posesFull={posesFull} ended={eventStatus(event, now) === "encerrado"} />
    {/* até o primeiro convidado, a única tarefa é chamar gente: nenhuma oferta. O presente não ganha prazo por ter esperado.
        Depois, ele some quando o aviso de limite aparece (o aviso já mostra o desconto) */}
    {guests > 0 && info.loaded && (info.current?.isFree ?? true) && eventStatus(event, now) !== "encerrado" && !limitState(guests, event.capacity, posesFull)
      && <WelcomeOffer eventId={event.id} mode="show" />}
    <HostWhatsappOptIn />
  </>;

  const ended = eventStatus(event, now) === "encerrado";
  // uma leitura que falhou também cai no Grátis e sem pedido: quem garante é o banco, que confere tudo de novo
  const encheu = info.loaded && info.current?.isFree === true && !ended && event.capacity !== null && guests >= event.capacity
    && !(info.order && ["criado", "pendente"].includes(info.order.status)) && validapayCheckoutEnabled();
  const fase: EtapaPainel = now < event.startAt ? "preparar" : !ended ? "festa" : reveal === "pendente" ? "laboratorio" : "revelado";
  const tz = event.timezone;
  const end = endAt(event);
  const hero = blocoPrincipal({ event, fase, cor, now, photos: live.length, lastHour, guests });
  const semConvidado = guests === 0 ? passoSemConvidado(event, now, { whatsapp: whatsappInvite(event, inviteUrl(siteOrigin(), event.code), now), qr: `${base}/qr` }) : null;
  if (semConvidado?.whatsapp) semConvidado.onAcao = () => markStep(event.id, "convite_enviado");
  const proximo: PainelFasesProps["proximo"] =
    reports > 0 && fase !== "preparar" ? { titulo: `Revise ${nf(reports)} ${plural(reports, "denúncia", "denúncias")}`, texto: "Só você vê as denúncias. Mantenha ou esconda cada uma.", acao: "Abrir moderação", href: `${base}/moderacao`, tom: "alerta" }
    : semConvidado ? semConvidado
    : fase === "preparar" && moments === 0 ? { titulo: "Monte a programação", texto: "Os convidados veem os horários e cada foto leva o momento em que foi tirada.", acao: "Abrir programação", href: `${base}/momentos`, icone: "calendario" }
    : fase === "preparar" ? { titulo: "Tudo pronto para a festa", texto: `${nf(guests)} ${plural(guests, "convidado já entrou", "convidados já entraram")}. Compartilhe de novo perto do dia.`, acao: "Compartilhar convite", href: `${base}/compartilhar`, icone: "enviar" }
    : fase === "festa" ? { titulo: "Fale com os convidados", texto: "Um aviso curto aparece na tela de todo mundo. Bom para o bolo ou a primeira dança.", acao: "Escrever aviso", href: `${base}/aviso`, icone: "comentario" }
    : live.length === 0 ? { titulo: "Nenhuma foto no filme", texto: "A festa acabou e ninguém fotografou. Se a data mudou, ajuste o dia da festa.", acao: "Abrir ajustes", href: `${base}/configuracoes`, icone: "calendario" }
    : fase === "laboratorio" ? { titulo: "Revise antes de revelar", texto: "O filme fechou. Até a revelação, só você vê as fotos: esconda o que não deve aparecer.", acao: `Ver ${plural(live.length, "a foto", `as ${nf(live.length)} fotos`)}`, href: `${base}/conteudo`, icone: "olho" }
    : { titulo: "Baixe o álbum", texto: "Todas as fotos em alta, num ZIP, e a lista de quem fotografou.", acao: "Abrir downloads", href: `${base}/downloads`, icone: "baixar" };
  const marcos: PainelFasesProps["marcos"] = [
    "criado", weekdayTime(event.startAt, tz, now), weekdayTime(end, tz, now), event.revealAt ? weekdayTime(event.revealAt, tz, now) : "no fim",
  ];
  return (
    <>
    <PainelFases
      name={event.title} fase={fase} marcos={marcos} semRevelacao={!event.revealEnabled} cor={cor} hero={hero}
      facts={{ guests: nf(guests), guestsOf: event.capacity === null ? "sem limite" : `de ${nf(event.capacity)}`, reports }}
      proximo={proximo}
      recentes={recentes.map((p) => ({ id: p.id, src: urls[p.id] }))}
      links={{
        convites: { sub: `${nf(links)} ${plural(links, "link", "links")}`, href: `${base}/convites` },
        programacao: { sub: `${nf(moments)} ${plural(moments, "momento", "momentos")}`, href: `${base}/momentos` },
        aparencia: { sub: CATEGORY_LABEL[event.category], href: `${base}/aparencia` },
        convidados: { sub: guests ? `${nf(guests)}${event.capacity === null ? "" : ` de ${nf(event.capacity)}`} ${plural(guests, "entrou", "entraram")}` : "ninguém ainda", href: `${base}/convidados` },
        avisos: { sub: notice ? "1 ativo" : "nenhum", href: `${base}/aviso` },
        moderacao: { sub: reports ? `${nf(reports)} ${plural(reports, "denúncia", "denúncias")}` : "nada a revisar", href: `${base}/moderacao` },
        conteudo: { sub: `${nf(live.length)} ${plural(live.length, "foto", "fotos")}`, href: `${base}/conteudo` },
        downloads: { sub: "ZIP e CSV", href: `${base}/downloads` },
        plano: { sub: near ? "Lotação chegando" : (info.current?.name ?? "Grátis"), href: `${base}/plano` },
      }}
      settingsHref={`${base}/configuracoes`}
      onBack={() => router.push("/eventos")}
      extra={extra}
    />
    <PopupLimite eventId={event.id} quando={encheu} timezone={event.timezone} cameraStyle={event.cameraStyle} category={event.category} />
    </>
  );
}
