"use client";

import { HostWhatsappOptIn } from "@/features/host-whatsapp/HostWhatsappOptIn";
import { UpgradeBanner } from "@/features/billing/UpgradeBanner";
import { PainelLembrete, lembreteDoPainel } from "@/features/events/PainelLembrete";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { endAt, eventStatus } from "@/domain/event";
import { computeRevealStatus } from "@/domain/reveal";
import { moderationQueue } from "@/domain/photo";
import { CATEGORY_LABEL } from "@/domain/options";
import { useAdmin } from "@/features/admin/context";
import { useModerationComments } from "@/features/admin/comments";
import { revealStamp, shortWhen, weekdayTime } from "@/features/admin/panel-format";
import { usePlanInfo } from "@/features/admin/PlanInfo";
import { capacityState } from "@/features/billing/capacity";
import { useApp } from "@/features/app/provider";
import { plural } from "@/lib/plural";
import { PainelResumo } from "@/revela/screens/PainelResumo";
import { PainelFases, type Fase, type PainelFasesProps } from "@/revela/screens/PainelFases";
import { direcaoExperimentalLiberada } from "@/lib/dev-tools";

const nf = (n: number) => n.toLocaleString("pt-BR");

/** Resumo do evento (17d): números, lotação e atalhos para cada parte do painel. */
export default function VisaoGeral() {
  const router = useRouter();
  const direcaoNova = useSearchParams()?.get("direcao") === "nova" && direcaoExperimentalLiberada();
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

  const extra = <>
    <UpgradeBanner eventId={event.id} isFree={info.loaded && (info.current?.isFree ?? true)} guests={guests} capacity={event.capacity}
      posesFull={posesFull} ended={eventStatus(event, now) === "encerrado"} />
    {!direcaoNova && <PainelLembrete eventId={event.id} lembrete={lembreteDoPainel(event, now, guests)} />}
    <HostWhatsappOptIn />
  </>;

  // Amostra da direção proposta (/painel/:id?direcao=nova): mesmo evento e mesmos destinos, organizado por fase.
  if (direcaoNova) {
    const reveal = computeRevealStatus(event, now);
    const ended = eventStatus(event, now) === "encerrado";
    const fase: Fase = now < event.startAt ? "preparar" : !ended ? "festa" : reveal === "pendente" ? "laboratorio" : "revelado";
    const tz = event.timezone;
    const end = endAt(event);
    const days = Math.max(0, Math.ceil((event.startAt - now) / 86_400_000));
    const hero: PainelFasesProps["hero"] =
      fase === "preparar" ? { k: "Faltam", n: days <= 1 ? (days === 1 ? "1 dia" : "Hoje") : `${days} dias`, note: shortWhen(event.startAt, tz) }
      : fase === "festa" ? { k: "Fotos guardadas", n: nf(live.length), note: lastHour > 0 ? `+${nf(lastHour)} na última hora` : "nenhuma na última hora" }
      : fase === "laboratorio" ? { k: "No laboratório", n: nf(live.length), note: event.revealAt ? `revelam ${shortWhen(event.revealAt, tz)}` : "revelam no fim" }
      : { k: event.revealEnabled ? "Reveladas" : "Fotos", n: nf(live.length), note: `de ${nf(guests)} ${plural(guests, "convidado", "convidados")}` };
    const proximo: PainelFasesProps["proximo"] =
      reports > 0 && fase !== "preparar" ? { titulo: `Revise ${nf(reports)} ${plural(reports, "denúncia", "denúncias")}`, texto: "Só você vê as denúncias. Mantenha ou esconda cada uma.", acao: "Abrir moderação", href: `${base}/moderacao`, tom: "alerta" }
      : fase === "preparar" && guests === 0 ? { titulo: "Espalhe o convite", texto: "Ninguém entrou ainda. Imprima o QR para as mesas ou mande o link do convite.", acao: "Ver convites e QR", href: `${base}/convites` }
      : fase === "preparar" && moments === 0 ? { titulo: "Monte a programação", texto: "Os convidados veem os horários e cada foto leva o momento em que foi tirada.", acao: "Abrir programação", href: `${base}/momentos` }
      : fase === "preparar" ? { titulo: "Tudo pronto para a festa", texto: `${nf(guests)} ${plural(guests, "convidado já entrou", "convidados já entraram")}. Compartilhe de novo perto do dia.`, acao: "Compartilhar convite", href: `${base}/compartilhar` }
      : fase === "festa" && guests === 0 ? { titulo: "Mostre o QR", texto: "A festa começou e ninguém entrou na câmera. Deixe o QR nas mesas e na entrada.", acao: "Ver o QR", href: `${base}/qr` }
      : fase === "festa" ? { titulo: "Fale com os convidados", texto: "Um aviso curto aparece na tela de todo mundo. Bom para o bolo ou a primeira dança.", acao: "Escrever aviso", href: `${base}/aviso` }
      : fase === "laboratorio" ? { titulo: "Revise antes de revelar", texto: "O filme fechou. Até a revelação, só você vê as fotos: esconda o que não deve aparecer.", acao: `Ver ${plural(live.length, "a foto", `as ${nf(live.length)} fotos`)}`, href: `${base}/conteudo` }
      : { titulo: "Baixe o álbum", texto: "Todas as fotos em alta, num ZIP, e a lista de quem fotografou.", acao: "Abrir downloads", href: `${base}/downloads` };
    const marcos: PainelFasesProps["marcos"] = [
      "CRIADO", weekdayTime(event.startAt, tz), weekdayTime(end, tz), event.revealAt ? weekdayTime(event.revealAt, tz) : "NO FIM",
    ];
    return (
      <PainelFases
        name={event.title} fase={fase} marcos={marcos} semRevelacao={!event.revealEnabled} hero={hero}
        facts={{ guests: nf(guests), guestsOf: event.capacity === null ? "sem limite" : `de ${nf(event.capacity)}`, reports }}
        proximo={proximo}
        links={{
          convites: { sub: `${nf(links)} ${plural(links, "link", "links")}`, href: `${base}/convites` },
          programacao: { sub: `${nf(moments)} ${plural(moments, "momento", "momentos")}`, href: `${base}/momentos` },
          aparencia: { sub: CATEGORY_LABEL[event.category], href: `${base}/aparencia` },
          convidados: { sub: guests ? `${nf(guests)} ${plural(guests, "entrou", "entraram")}` : "ninguém ainda", href: `${base}/convidados` },
          avisos: { sub: notice ? "1 ativo" : "nenhum", href: `${base}/aviso` },
          moderacao: { sub: reports ? `${nf(reports)} ${plural(reports, "denúncia", "denúncias")}` : "nada a revisar", href: `${base}/moderacao` },
          conteudo: { sub: `${nf(live.length)} ${plural(live.length, "foto", "fotos")}`, href: `${base}/conteudo` },
          downloads: { sub: fase === "revelado" ? "ZIP e CSV" : "depois da revelação", href: `${base}/downloads` },
          plano: { sub: near ? "Lotação chegando" : (info.current?.name ?? "Grátis"), href: `${base}/plano` },
        }}
        settingsHref={`${base}/configuracoes`}
        onBack={() => router.push("/eventos")}
        extra={extra}
      />
    );
  }

  return (
    <PainelResumo
      name={event.title}
      live={eventStatus(event, now) === "ativo"}
      stamp={revealStamp(event, now)}
      tiles={{
        guests: nf(guests), guestsOf: event.capacity === null ? "sem limite" : `de ${nf(event.capacity)}`,
        photos: nf(live.length), photosNote: lastHour > 0 ? `+${nf(lastHour)} na última hora` : "nenhuma na última hora",
        reports: nf(reports), reportsNote: reports > 0 ? "para revisar" : "nada a revisar",
      }}
      gauge={{ label: "Lugares usados", text: event.capacity === null ? nf(guests) : `${nf(guests)} de ${nf(event.capacity)}`, pct: event.capacity ? Math.min(100, Math.round((guests / event.capacity) * 100)) : 0, warn: near }}
      cards={[
        { sub: `${nf(guests)} ${plural(guests, "entrou", "entraram")}`, href: `${base}/convidados` },
        { sub: `${nf(links)} ${plural(links, "link", "links")}`, href: `${base}/convites` },
        { sub: `${nf(moments)} ${plural(moments, "momento", "momentos")}`, href: `${base}/momentos` },
        { sub: notice ? "1 ativo" : "nenhum", href: `${base}/aviso` },
        { sub: `${nf(reports)} ${plural(reports, "denúncia", "denúncias")}`, href: `${base}/moderacao` },
        { sub: "ZIP e CSV", href: `${base}/downloads` },
        { sub: CATEGORY_LABEL[event.category], href: `${base}/aparencia` },
        { sub: near ? "Lotação chegando" : (info.current?.name ?? "Grátis"), href: `${base}/plano` },
      ]}
      settingsHref={`${base}/configuracoes`}
      onBack={() => router.push("/eventos")}
      extra={extra}
    />
  );
}
