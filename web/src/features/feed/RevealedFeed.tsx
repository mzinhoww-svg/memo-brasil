"use client";

import dynamic from "next/dynamic";
import { HostBar } from "./HostBar";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type UIEvent } from "react";
import { eventStatus, retrospectiveOpen, isRevealed } from "@/domain/event";
import { visiblePhotos, type ReactionKind } from "@/domain/photo";
import { useApp } from "@/features/app/provider";
import { usePhotoUrls } from "@/features/app/hooks";
import { reactOptimistic } from "@/features/feed/optimistic";
import { createCloudComments, createLocalComments, type CommentsApi } from "@/features/comments/service";
import { CommentsOverlay, Overlay } from "@/features/feed/CommentsOverlay";
import { commentsText, firstName, initialOf, likesText, photoMoment, poseLabel, printStamp, reactionItems } from "@/features/feed/format";
import { useGuest } from "@/features/events/guest-context";
import { CreateYourOwn } from "@/features/reveal/CreateYourOwn";
import { MoreSheet } from "@/features/photos/components";
import { photoReasonAt } from "@/features/moderation/report-reasons";
import { reportPhoto } from "@/features/photos/service";
import { canDownloadOriginal, DOWNLOAD_DENIED_TEXT, downloadPhoto, DownloadNotAllowedError, reactorsOf } from "@/features/photos/share";
import { stampDay } from "@/features/guest/format";
import { DENUNCIA_MOTIVOS_FOTO, DenunciaFoto, FeedDenunciar } from "@/revela/screens/FeedDenunciar";
import type { FeedPostData, FeedStory, FeedView } from "@/revela/screens/FeedEvento";
import { revealFeed } from "@/lib/motion/revela-motion";
import { useFirstOpen } from "@/lib/motion/use-moments";
import { readFeedScroll, saveFeedScroll } from "./feed-scroll";
import { useDirecaoConvidado } from "@/revela/convidado/flag";
import { useSharedPhoto } from "@/revela/convidado/useSharedPhoto";
import { CvFestaRevelada } from "@/revela/convidado/CvFesta";
import { CvFotoAberta } from "@/revela/convidado/CvFotoAberta";
import type { CvPhoto } from "@/revela/convidado/CvPrint";
import { useCvTabs } from "@/features/convidado/tabs";
import { RetroRow, useAgenda, useNotice } from "@/features/convidado/FestaAgora";
import { revealShort } from "@/features/guest/format";
// tela antiga: só abre em dev com ?direcao=atual, fora do pacote inicial
const FeedReacoes = dynamic(() => import("@/revela/screens/FeedReacoes").then((m) => m.FeedReacoes));
// tela antiga: só abre em dev com ?direcao=atual, fora do pacote inicial
const FeedEvento = dynamic(() => import("@/revela/screens/FeedEvento").then((m) => m.FeedEvento));

const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const PAGE = 20;
/** Eventos cuja virada (revealFeed) já tocou nesta sessão: voltar ao feed depois não repete. */
const TURNED = new Set<string>();
const VIEW_KEY = "mm-feed-view";
/** Formato escolhido pela pessoa (lista ou grade de 3 colunas); lembrado neste aparelho. */
function readView(): FeedView {
  try { return window.localStorage.getItem(VIEW_KEY) === "grade" ? "grade" : "lista"; } catch { return "lista"; }
}

/** 24d · 24e · 24f · 24g: o feed do evento revelado, ligado às fotos, reações e comentários reais. */
export function RevealedFeed() {
  const { repos, backend } = useApp();
  const { event, user, viewer, now, photos, reactions, participants, refresh, revealStatus, developed, celebrating } = useGuest();
  // posição guardada ao sair do feed (Retrospectiva, Minhas, Você…): autor e paginação voltam como estavam, a rolagem logo abaixo
  const [saved] = useState(() => (typeof window === "undefined" ? undefined : readFeedScroll(event.code)));
  const [pickedAuthor, setAuthor] = useState(() => saved?.author ?? "t");
  const [view, setViewState] = useState<FeedView>(() => (typeof window === "undefined" ? "lista" : readView()));
  const setView = (v: FeedView) => { setViewState(v); try { window.localStorage.setItem(VIEW_KEY, v); } catch { /* sem armazenamento: vale só nesta visita */ } };
  const [limit, setLimit] = useState(() => Math.max(PAGE, saved?.limit ?? PAGE));
  const [openId, setOpenId] = useState<string | undefined>();
  const [commentsFor, setCommentsFor] = useState<string | undefined>();
  const [moreFor, setMoreFor] = useState<string | undefined>();
  const [reportFor, setReportFor] = useState<{ id: string; reason: number; busy: boolean; sent: boolean; error: boolean } | undefined>();
  const [note, setNote] = useState<string | undefined>();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const revealed = isRevealed(event, now);
  const direcao = useDirecaoConvidado();
  const shared = useSharedPhoto();
  const cvTabs = useCvTabs("festa");
  const agenda = useAgenda();
  const cvNotice = useNotice();

  const api: CommentsApi = useMemo(
    () => (backend === "supabase" ? createCloudComments() : createLocalComments({ id: user.id, name: user.name }, { revealed: () => true, eventOf: () => event.id })),
    [backend, user.id, user.name, event.id],
  );
  const loadCounts = useCallback(async () => {
    if (!revealed) return;
    try { setCounts(await api.counts(event.id)); } catch { /* sem contagem: o feed segue sem o número */ }
  }, [api, event.id, revealed]);
  useEffect(() => {
    const t = setTimeout(() => void loadCounts(), 0);
    return () => clearTimeout(t);
  }, [loadCounts]);

  const all = useMemo(() => visiblePhotos(event, photos, viewer, now).sort((a, b) => photoMoment(b) - photoMoment(a) || b.id.localeCompare(a.id)), [event, photos, viewer, now]);
  const authors = useMemo(() => {
    const m = new Map<string, { id: string; name: string; n: number }>();
    for (const p of all) m.set(p.authorId, { id: p.authorId, name: p.authorName, n: (m.get(p.authorId)?.n ?? 0) + 1 });
    return [...m.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 12);
  }, [all]);
  // autor guardado que já não tem foto visível (removida, moderada): volta a "Todas"
  const author = pickedAuthor === "t" || all.some((p) => p.authorId === pickedAuthor) ? pickedAuthor : "t";
  const shown = useMemo(() => (author === "t" ? all : all.filter((p) => p.authorId === author)), [all, author]);
  const scroller = useRef<HTMLDivElement>(null);
  const pos = useRef({ top: saved?.top ?? 0, limit, author });
  const frame = useRef<number | null>(null);
  const flush = useCallback(() => { saveFeedScroll(event.code, pos.current); }, [event.code]);
  const onScroll = useCallback((e: UIEvent<HTMLDivElement>) => {
    pos.current.top = e.currentTarget.scrollTop;
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => { frame.current = null; flush(); });
  }, [flush]);
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    flush();
  }, [flush]);
  useEffect(() => {
    pos.current.limit = limit;
    pos.current.author = author;
    flush();
  }, [limit, author, flush]);
  // restaura a rolagem no primeiro commit com posts: os cartões têm proporção fixa, então a altura já está certa
  const restored = useRef(false);
  const hasPosts = shown.length > 0;
  useLayoutEffect(() => {
    const el = scroller.current;
    if (restored.current || !el || !hasPosts) return;
    restored.current = true;
    const want = saved?.top ?? 0;
    if (want <= 0) return;
    el.scrollTop = want;
    const id = requestAnimationFrame(() => { if (Math.abs(el.scrollTop - want) > 2) el.scrollTop = want; });
    return () => cancelAnimationFrame(id);
  }, [hasPosts, saved]);
  const page = shown.slice(0, limit);
  const curId = direcao ? shared.openId : openId;
  const open = curId ? shown.findIndex((p) => p.id === curId) : -1;
  const develop = useFirstOpen(curId); // a foto revela (rv-develop) só na primeira vez que abre
  // posts da lista: miniatura (cai na original quando não há); foto aberta e vizinhas: inteira. Mesma URL em todas as telas.
  const urls = usePhotoUrls(page, "thumb");
  const near = useMemo(() => (open >= 0 ? [shown[open], shown[open - 1], shown[open + 1]].filter((p) => p !== undefined) : []), [open, shown]);
  const fullUrls = usePhotoUrls(near, "full");

  // virada da revelação: se o feed nasceu da passagem pendente → revelada, as primeiras fotos chegam cobertas de azul e o azul sai de cima
  const [veil, setVeil] = useState<{ ids: string[]; done: boolean } | null>(null);
  const [unveiled, setUnveiled] = useState<ReadonlySet<string>>(new Set());
  if (veil === null && developed && !TURNED.has(event.id) && page.length > 0) setVeil({ ids: page.slice(0, 4).map((p) => p.id), done: false });
  const [veilWaited, setVeilWaited] = useState(false);
  useEffect(() => {
    if (!veil) return;
    const t = setTimeout(() => setVeilWaited(true), 2500);
    return () => clearTimeout(t);
  }, [veil === null]); // eslint-disable-line react-hooks/exhaustive-deps
  const turning = useRef(false);
  useEffect(() => {
    if (!veil || veil.done || celebrating || turning.current) return;
    if (!veilWaited && veil.ids.some((id) => !urls[id])) return; // espera as fotos reais chegarem
    const items = veil.ids.flatMap((id) => {
      const post = document.querySelector(`article.post[data-post-id="${id}"], article.cv-post[data-post-id="${id}"]`);
      const veu = post?.querySelector<HTMLElement>(".rvm-lock");
      return veu ? [{ id, veu }] : [];
    });
    turning.current = true;
    TURNED.add(event.id);
    void revealFeed(items.map((x) => x.veu), (i) => setUnveiled((s) => new Set(s).add(items[i].id))).then(() => setVeil((v) => v && { ...v, done: true }));
  }, [veil, celebrating, veilWaited, urls, event.id]);

  const likeCount = (id: string) => reactions.filter((r) => r.photoId === id).length;
  const mine = (id: string) => reactions.find((r) => r.photoId === id && r.authorId === user.id);
  const toPost = useCallback((p: (typeof all)[number]): FeedPostData => ({
    id: p.id, avatar: initialOf(p.authorName), author: firstName(p.authorName), pose: poseLabel(p, all, event),
    imageSrc: urls[p.id] ?? BLANK, stampLeft: printStamp(photoMoment(p), event.timezone), stampRight: firstName(p.authorName),
    canDownload: canDownloadOriginal(event, { host: viewer.host, userId: user.id }, p), downloadLabel: "Baixar em alta", liked: Boolean(mine(p.id)), likesText: likesText(likeCount(p.id)), veiled: Boolean(veil && !veil.done && veil.ids.includes(p.id) && !unveiled.has(p.id)), caption: p.caption, commentsText: commentsText(counts[p.id] ?? 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [all, event, urls, reactions, counts, user.id, veil, unveiled]);

  async function onReact(photoId: string, kind: ReactionKind) {
    if (!event.reactionsEnabled) { setNote("O anfitrião desligou as reações deste evento."); return; }
    // otimista: aparece na hora; grava e reconcilia por baixo, sem reler o evento inteiro
    if (!(await reactOptimistic(repos, event, photoId, user.id, kind, now, mine(photoId)))) setNote("Não deu para registrar a reação. Tente de novo.");
  }
  const onLike = (id: string) => void onReact(id, mine(id)?.kind ?? "amei");
  async function share() {
    const url = `${window.location.origin}/e/${event.code}`;
    try {
      if (navigator.share) await navigator.share({ title: event.title, url });
      else { await navigator.clipboard?.writeText(url); setNote("Link do evento copiado."); }
    } catch { /* cancelado pela pessoa */ }
  }
  async function download(id: string) {
    const p = photos.find((x) => x.id === id);
    try {
      setNote(p && (await downloadPhoto(repos, p)) ? "Foto baixada." : "Não deu para baixar essa foto. Tente de novo.");
    } catch (e) {
      setNote(e instanceof DownloadNotAllowedError ? DOWNLOAD_DENIED_TEXT : "Não deu para baixar essa foto. Tente de novo.");
    }
  }
  async function sendPhotoReport() {
    if (!reportFor || reportFor.busy || reportFor.sent) return;
    setReportFor({ ...reportFor, busy: true, error: false });
    try {
      await reportPhoto(repos, reportFor.id, photoReasonAt(reportFor.reason));
      setReportFor((r) => r && { ...r, busy: false, sent: true });
      await refresh();
    } catch {
      setReportFor((r) => r && { ...r, busy: false, error: true });
    }
  }

  // paginação sem botão: a sentinela no fim da lista pede mais fotos ao chegar na tela
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || shown.length <= limit || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setLimit((n) => n + PAGE); }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [shown.length, limit]);

  // setas do teclado na foto aberta
  useEffect(() => {
    if (open < 0 || direcao) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && open > 0) setOpenId(shown[open - 1].id);
      if (e.key === "ArrowRight" && open < shown.length - 1) setOpenId(shown[open + 1].id);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, shown, direcao]);

  const stories: FeedStory[] = [{ id: "t", name: "Todas", avatar: "T", on: author === "t" }, ...authors.map((a) => ({ id: a.id, name: firstName(a.name), avatar: initialOf(a.name), on: author === a.id }))];
  const notice = event.notice && (!event.notice.expiresAt || event.notice.expiresAt > now) && (!(event.notice as { startsAt?: number }).startsAt || (event.notice as { startsAt?: number }).startsAt! <= now) ? event.notice.text : undefined;
  const commentPost = commentsFor ? shown.concat(all).find((p) => p.id === commentsFor) : undefined;
  const openPhoto = open >= 0 ? shown[open] : undefined;
  const morePhoto = moreFor ? photos.find((p) => p.id === moreFor) : undefined;
  const reportPhotoRow = reportFor ? photos.find((p) => p.id === reportFor.id) : undefined;

  if (direcao) {
    const toCv = (p: (typeof all)[number]): CvPhoto => ({
      id: p.id, thumb: urls[p.id] ?? "", full: fullUrls[p.id] ?? urls[p.id] ?? "", author: firstName(p.authorName), avatar: initialOf(p.authorName),
      pose: poseLabel(p, all, event), stamp: printStamp(photoMoment(p), event.timezone), moment: p.moment, caption: p.caption,
      likes: likeCount(p.id), comments: counts[p.id] ?? 0, liked: Boolean(mine(p.id)),
      veiled: Boolean(veil && !veil.done && veil.ids.includes(p.id) && !unveiled.has(p.id)),
    });
    return (
      <>
        <CvFestaRevelada
          guardada={revealStatus === "pendente"}
          stamp={stampDay(event.startAt, event.timezone)} title={event.title} live={eventStatus(event, now) === "ativo"} revealLine={revealShort(event, revealed)}
          notice={cvNotice} agenda={agenda.resumo} onAgenda={agenda.onAgenda} tabs={cvTabs}
          hostBar={viewer.host ? (
            <div style={{ marginBottom: "var(--space-3)" }}>
              <HostBar />
              {revealStatus === "pendente" && <p className="cv-sub" role="status">Revelação pendente: os convidados ainda não veem as fotos. Você vê tudo como anfitrião.</p>}
            </div>
          ) : undefined}
          retro={<RetroRow />}
          photos={page.map(toCv)} total={shown.length}
          people={authors.map((a) => ({ id: a.id, name: firstName(a.name), avatar: initialOf(a.name) }))}
          who={author} onWho={(id) => { setAuthor(id); setLimit(PAGE); }} view={view} onView={setView}
          scrollRef={scroller} onScroll={onScroll}
          onOpen={shared.open} onLike={onLike} onComments={setCommentsFor} onShare={() => void share()}
          onDownload={(id) => void download(id)} onMore={setMoreFor}
          after={(
            <>
              <div ref={sentinel} aria-hidden="true" style={{ height: 1 }} />
              {note && <p className="cv-sub" role="status" style={{ textAlign: "center", margin: "8px 0 16px" }}>{note}</p>}
              {!viewer.host && <div style={{ margin: "8px 0 24px" }}><CreateYourOwn eventId={event.id} userId={user.id} /></div>}
            </>
          )}
        />
        {openPhoto && (
          <CvFotoAberta
            photo={toCv(openPhoto)} position={`${open + 1} de ${shown.length}`} develop={develop}
            reactions={reactionItems(openPhoto.id, reactions, user.id).map((r) => ({ kind: r.id, label: r.label, count: r.count, mine: Boolean(r.on) }))}
            onClose={shared.close} onPrev={open > 0 ? () => shared.go(shown[open - 1].id) : undefined} onNext={open < shown.length - 1 ? () => shared.go(shown[open + 1].id) : undefined}
            onReact={(k) => void onReact(openPhoto.id, k as ReactionKind)} onComment={() => setCommentsFor(openPhoto.id)} onMore={() => setMoreFor(openPhoto.id)}
            onDownload={canDownloadOriginal(event, { host: viewer.host, userId: user.id }, openPhoto) ? () => void download(openPhoto.id) : undefined}
          />
        )}
        {commentsFor && commentPost && (
          <CommentsOverlay api={api} photoId={commentsFor} post={toPost(commentPost)} title={event.title} me={user.name} now={now} onClose={() => setCommentsFor(undefined)} onChanged={() => void loadCounts()} />
        )}
        {morePhoto && (
          <MoreSheet
            reactors={reactorsOf(morePhoto, reactions, participants, user, { id: event.hostId, name: event.hostName })}
            editHref={`/e/${event.code}/editar/${morePhoto.id}`} onDownload={canDownloadOriginal(event, { host: viewer.host, userId: user.id }, morePhoto) ? () => downloadPhoto(repos, morePhoto) : undefined}
            onClose={() => setMoreFor(undefined)}
            onReport={async () => { await reportPhoto(repos, morePhoto.id); await refresh(); }}
            onRequestReport={() => { setMoreFor(undefined); setReportFor({ id: morePhoto.id, reason: 1, busy: false, sent: false, error: false }); }}
          />
        )}
        {reportFor && reportPhotoRow && (
          <Overlay label="Denunciar foto">
            <FeedDenunciar
              title={event.title} alvo={urls[reportFor.id] ? <DenunciaFoto src={urls[reportFor.id]} /> : null} reasons={DENUNCIA_MOTIVOS_FOTO} selected={reportFor.reason} onSelect={(i) => setReportFor({ ...reportFor, reason: i })}
              onBack={() => setReportFor(undefined)} onSubmit={reportFor.sent ? () => setReportFor(undefined) : () => void sendPhotoReport()}
              cta={reportFor.sent ? "Fechar" : reportFor.busy ? "Enviando…" : "Enviar denúncia"} disabled={reportFor.busy}
              message={reportFor.sent ? "Denúncia enviada. O anfitrião vai analisar." : reportFor.error ? "Não deu para enviar a denúncia. Tente de novo." : undefined}
            />
          </Overlay>
        )}
        {agenda.sheet}
      </>
    );
  }

  return (
    <>
      <FeedEvento
        code={event.code} stamp={stampDay(event.startAt, event.timezone)} title={event.title} bellHref={`/e/${event.code}/aviso-email`}
        stories={stories} onStory={(id) => { setAuthor(id); setLimit(PAGE); }} view={view} onView={setView}
        posts={page.map(toPost)} scroll scrollRef={scroller} onScroll={onScroll}
        onOpen={setOpenId} onLike={onLike} onComments={setCommentsFor} onShare={() => void share()} onDownload={(id) => void download(id)} onMore={setMoreFor}
        notice={(notice || viewer.host || (viewer.host && revealStatus === "pendente") || retrospectiveOpen(event, now, false)) ? (
          <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "4px" }}>
            {viewer.host && <HostBar />}
            {notice && <p className="rv-caption">{notice}</p>}
            {viewer.host && revealStatus === "pendente" && <p className="rv-caption" role="status">Revelação pendente: os convidados ainda não veem as fotos. Você vê tudo como anfitrião.</p>}
            {retrospectiveOpen(event, now, false) && <Link className="rv-caption" href={`/e/${event.code}/retrospectiva`} style={{ textDecoration: "underline" }}>Ver a retrospectiva</Link>}
          </div>
        ) : undefined}
        after={(
          <>
            {shown.length === 0 && <p className="rv-caption" style={{ textAlign: "center", margin: "24px 0" }}>Ainda sem fotos. Viu alguma coisa boa? Posta.</p>}
            <div ref={sentinel} aria-hidden="true" style={{ height: 1 }} />
            {note && <p className="rv-caption" role="status" style={{ textAlign: "center", margin: "8px 0 16px" }}>{note}</p>}
            {!viewer.host && <div style={{ margin: "8px 0 24px" }}><CreateYourOwn eventId={event.id} userId={user.id} /></div>}
          </>
        )}
      />

      {openPhoto && (
        <Overlay label="Foto aberta">
          <FeedReacoes
            position={`${open + 1} de ${shown.length}`} imageSrc={fullUrls[openPhoto.id] ?? urls[openPhoto.id] ?? BLANK} develop={develop}
            stampLeft={printStamp(photoMoment(openPhoto), event.timezone)} stampRight={`por ${firstName(openPhoto.authorName)}`}
            avatar={initialOf(openPhoto.authorName)} author={firstName(openPhoto.authorName)}
            meta={`${poseLabel(openPhoto, all, event)} · ${openPhoto.moment}`}
            reactions={reactionItems(openPhoto.id, reactions, user.id)}
            onClose={() => setOpenId(undefined)} onMore={() => setMoreFor(openPhoto.id)} onReact={(k) => void onReact(openPhoto.id, k as ReactionKind)}
            onComment={() => setCommentsFor(openPhoto.id)} onDownload={() => void download(openPhoto.id)}
            canDownload={canDownloadOriginal(event, { host: viewer.host, userId: user.id }, openPhoto)} downloadLabel="Baixar em alta"
            onPrev={open > 0 ? () => setOpenId(shown[open - 1].id) : undefined} onNext={open < shown.length - 1 ? () => setOpenId(shown[open + 1].id) : undefined}
          />
          {note && <p className="rv-caption" role="status" style={{ position: "absolute", left: 0, right: 0, bottom: 4, textAlign: "center" }}>{note}</p>}
        </Overlay>
      )}

      {commentsFor && commentPost && (
        <CommentsOverlay api={api} photoId={commentsFor} post={toPost(commentPost)} title={event.title} me={user.name} now={now} onClose={() => setCommentsFor(undefined)} onChanged={() => void loadCounts()} />
      )}

      {morePhoto && (
        <MoreSheet
          reactors={reactorsOf(morePhoto, reactions, participants, user, { id: event.hostId, name: event.hostName })}
          editHref={`/e/${event.code}/editar/${morePhoto.id}`} onDownload={canDownloadOriginal(event, { host: viewer.host, userId: user.id }, morePhoto) ? () => downloadPhoto(repos, morePhoto) : undefined}
          onClose={() => setMoreFor(undefined)}
          onReport={async () => { await reportPhoto(repos, morePhoto.id); await refresh(); }}
          onRequestReport={() => { setMoreFor(undefined); setReportFor({ id: morePhoto.id, reason: 1, busy: false, sent: false, error: false }); }}
        />
      )}

      {reportFor && reportPhotoRow && (
        <Overlay label="Denunciar foto">
          <FeedDenunciar
            title={event.title} alvo={urls[reportFor.id] ? <DenunciaFoto src={urls[reportFor.id]} /> : null} reasons={DENUNCIA_MOTIVOS_FOTO} selected={reportFor.reason} onSelect={(i) => setReportFor({ ...reportFor, reason: i })}
            onBack={() => setReportFor(undefined)} onSubmit={reportFor.sent ? () => setReportFor(undefined) : () => void sendPhotoReport()}
            cta={reportFor.sent ? "Fechar" : reportFor.busy ? "Enviando…" : "Enviar denúncia"} disabled={reportFor.busy}
            message={reportFor.sent ? "Denúncia enviada. O anfitrião vai analisar." : reportFor.error ? "Não deu para enviar a denúncia. Tente de novo." : undefined}
          />
        </Overlay>
      )}
    </>
  );
}
