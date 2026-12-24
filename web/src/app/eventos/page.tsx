"use client";

import { HostSignInButtons } from "@/features/auth/HostSignInButtons";
import Link from "next/link";
import { Button, LiveIndicator, Logo, ScreenSkeleton } from "@/components/revela";
import { HostTabs } from "@/revela/HostTabs";
import { endAt, eventStatus, type MemoEvent } from "@/domain/event";
import { shortWhen } from "@/features/admin/panel-format";
import { FaseTag } from "@/components/revela/FaseTag";
import { computeRevealStatus, faseDe } from "@/domain/reveal";
import { revealDayTime } from "@/features/invitations/invite-copy";
import { Mascote } from "@/revela/Mascote";
import { CamRecorte } from "@/components/revela/CamRecorte";
import { hhmm } from "@/features/guest/format";
import { AnfitriaoInicio } from "@/revela/screens/AnfitriaoInicio";
import { formatDate, useCachedQuery } from "@/features/app/hooks";
import { loadMyEvents, type MyEvents } from "@/features/app/my-events";
import { wrapOf } from "@/domain/options";
import { useApp } from "@/features/app/provider";

/** Meus eventos: gestão separada da apresentação pública. Só os eventos da própria conta (criados ou em que entrou). */
export default function MeusEventos() {
  const { repos, ready, user, now, backend, canCreate } = useApp();
  // cache de módulo: voltar do painel para cá mostra na hora o que já foi lido e atualiza por baixo
  const mine = useCachedQuery<MyEvents>("meus-eventos", ready && user ? user.id : undefined, () => loadMyEvents(repos, user!.id, now()));
  const data = mine.data;
  const failed = mine.failed;
  const load = mine.refresh;

  const organizer = backend === "local" || canCreate;
  const hero = data ? (data.active[0] ?? data.ended[0]) : undefined;
  const counts = useCachedQuery<{ guests: number; photos: number }>(
    "contagens-evento", user && hero ? `${user.id}|${hero.id}` : undefined,
    async () => { const [guests, photos] = await Promise.all([repos.participants.count(hero!.id), repos.photos.count(hero!.id)]); return { guests, photos }; },
  ).data;
  const nowMs = now();
  const revealText = (e: MemoEvent) => {
    if (!e.revealEnabled) return "Fotos na hora";
    if (e.revealedAt || (e.revealAt && e.revealAt <= nowMs) ) return "Revelada";
    if (!e.revealAt) return "Revela quando acabar";
    const days = revealDayTime(e.revealAt, e.timezone, nowMs).daysAhead; // dias do calendário da festa, não blocos de 24 h
    return days <= 0 ? "Revela hoje" : days === 1 ? "Revela amanhã" : `Revela em ${days} dias`;
  };

  const row = (e: MemoEvent, host: boolean) => {
    const live = eventStatus(e, nowMs) === "ativo";
    return (
    <li key={e.id} className="app-card app-card--borda" style={{ listStyle: "none" }}>
      <div className="app-between">
        {live && nowMs >= e.startAt ? <LiveIndicator /> : <span className="app-muted">{live ? `Começa ${shortWhen(e.startAt, e.timezone)}` : "Encerrado"}</span>}
        <span className="meta app-muted">{formatDate(e.startAt)}</span>
      </div>
      <span className="titulo-card">{e.title}</span>
      <FaseTag fase={faseDe(computeRevealStatus(e, nowMs))}>{revealText(e)}</FaseTag>
      <div className="app-row">
        <Button variant="pequeno" href={`/e/${e.code}/agora`}>Ver a festa</Button>
        {host && <Button variant="pequeno" href={`/painel/${e.id}`}>Painel</Button>}
      </div>
    </li>
    );
  };

  // carregando: o quadro de "Suas câmeras" (a tela que abre para quem tem eventos), sem pular quando os dados chegam
  if (!ready || (user && !data && !failed)) return <ScreenSkeleton label="Carregando seus eventos…" tabs={<HostTabs current="cameras" />} />;
  let body;
  if (!user || (!organizer && !data?.joined.length)) {
    body = (
      <>
        <CamRecorte wrap="festa" />
        <p className="corpo app-p app-muted">Entre para ver os eventos que você criou.</p>
        <HostSignInButtons next="/eventos" />
        <Button href="/entrar" variant="texto">Entrar com código</Button>
      </>
    );
  } else if (failed) {
    body = (
      <div className="app-banner" role="alert">
        <span>Não conseguimos carregar seus eventos. Confira a conexão.</span>
        <Button variant="pequeno" onClick={() => void load()}>Tentar de novo</Button>
      </div>
    );
  } else if (data && !data.active.length && !data.ended.length && !data.joined.length) {
    body = (
      <>
        <div className="vazio-mascote"><Mascote nome="festa" largura={330} /></div>
        <p className="corpo app-p app-muted">Você ainda não criou nenhum evento.</p>
        <Button href="/criar" variant="cta" block>Criar meu evento grátis</Button>
      </>
    );
  }

  if (data && (data.active.length || data.ended.length)) {
    const mine = [...data.active, ...data.ended];
    const heroEv = mine[0];
    const heroLive = eventStatus(heroEv, nowMs) === "ativo";
    const started = nowMs >= heroEv.startAt;
    const endAtMs = endAt(heroEv);
    return (
      <AnfitriaoInicio
        hero={{
          name: heroEv.title, wrap: wrapOf(heroEv.cameraStyle), fase: faseDe(computeRevealStatus(heroEv, nowMs)), faseTexto: revealText(heroEv), live: heroLive && started,
          stamp: heroLive && !started ? shortWhen(heroEv.startAt, heroEv.timezone) : heroLive ? `Fecha ${hhmm(endAtMs, heroEv.timezone)}` : "Encerrada",
          caption: counts ? `${counts.guests} ${counts.guests === 1 ? "convidado entrou" : "convidados entraram"} · ${counts.photos} ${counts.photos === 1 ? "pose tirada" : "poses tiradas"}` : " ",
          openHref: `/e/${heroEv.code}/agora`, openLabel: heroLive ? undefined : "Ver a festa", panelHref: `/painel/${heroEv.id}`, qrHref: `/painel/${heroEv.id}/qr`,
          onShare: () => { const url = `${window.location.origin}/e/${heroEv.code}`; if (navigator.share) void navigator.share({ title: heroEv.title, url }).catch(() => undefined); else void navigator.clipboard?.writeText(url); },
        }}
        shelf={[...mine.slice(1), ...data.joined].map((e) => ({ id: e.id, name: e.title, wrap: wrapOf(e.cameraStyle), fase: faseDe(computeRevealStatus(e, nowMs)), faseTexto: revealText(e), href: e.hostId === user?.id ? `/painel/${e.id}` : `/e/${e.code}/agora` }))}
      />
    );
  }
  if (data && data.joined.length) {
    body = <section className="app-stack-sm"><h2 className="titulo-card app-h1">Festas em que você entrou</h2><ul className="app-stack" style={{ padding: 0, margin: 0 }}>{data.joined.map((e) => row(e, false))}</ul>{organizer && <Button href="/criar" block>Criar meu evento</Button>}</section>;
  }

  // com conta, a casa é a mesma nos três estados (vazia, só convidado, com câmeras): título e abas no lugar de sempre
  if (user && !failed && organizer) {
    return (
      <div className="scr">
        <div className="safe safe--tabs">
          <h1 className="rv-title-lg" style={{ fontSize: "1.875rem" }}>Suas câmeras</h1>
          <div className="app-stack eventos-vazio">{body}</div>
        </div>
        <HostTabs current="cameras" />
        <div className="home-ind" />
      </div>
    );
  }

  return (
    <main className="app-col app-col--card app-fluid">
      <div className="app-topbar">
        <Link href="/" aria-label="revela, início"><Logo tamanho={36} /></Link>
      </div>
      <div className="app-screen">
        <h1 className="titulo-tela app-h1">Meus eventos</h1>
        {body}
      </div>
    </main>
  );
}
