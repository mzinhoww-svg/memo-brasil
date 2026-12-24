"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { isRevealed, shotsLeft, eventStatus } from "@/domain/event";
import { visiblePhotos, type Photo, type ReactionKind } from "@/domain/photo";
import { usePhotoUrls } from "@/features/app/hooks";
import { useApp } from "@/features/app/provider";
import { useGuest } from "@/features/events/guest-context";
import { reactOptimistic } from "@/features/feed/optimistic";
import { firstName, initialOf, photoMoment, poseLabel, printStamp, reactionItems } from "@/features/feed/format";
import { hhmm, revealShort } from "@/features/guest/format";
import { myPoseTimes } from "@/features/photos/pose-times";
import { useRollPicker } from "@/features/photos/roll-picker";
import { canDownloadOriginal, downloadPhoto } from "@/features/photos/share";
import { useQueuedUsed, useUploadQueue } from "@/features/photos/upload-queue-provider";
import { useSmartAlbum, useSmartAlbumUi } from "@/features/smart-album/use-smart-album";
import { WhatsappOptIn } from "@/features/whatsapp/WhatsappOptIn";
import { CvFotoAberta } from "@/revela/convidado/CvFotoAberta";
import { CvFotos, type CvFotosSeg } from "@/revela/convidado/CvFotos";
import type { CvPhoto } from "@/revela/convidado/CvPrint";
import { useSharedPhoto } from "@/revela/convidado/useSharedPhoto";
import { IcRosto, IcSeta } from "@/revela/convidado/icons";
import { useCvTabs } from "./tabs";

type FaceState = "desligada" | "sem-selfie" | "pronta";

/** "Em que apareço": só com a busca por rosto disponível no evento. */
function FaceSegment({ children, onIds }: { children: (face: { state: FaceState; ids: string[] } | null) => React.ReactNode; onIds: (ids: string[]) => void }) {
  const sa = useSmartAlbum();
  const f = sa.state?.face;
  const key = sa.matches.map((m) => m.photoId).join();
  useEffect(() => { onIds(key ? key.split(",") : []); }, [key, onIds]);
  if (!f || !f.available || f.hostDisabled) return <>{children(null)}</>;
  const state: FaceState = !f.consented ? "desligada" : f.profile !== "ready" ? "sem-selfie" : "pronta";
  return <>{children({ state, ids: sa.matches.map((m) => m.photoId) })}</>;
}

/** Fotos (P3): uma aba, com "Que eu tirei" e "Em que apareço". */
export function FotosAba({ initial }: { initial?: CvFotosSeg }) {
  const { repos } = useApp();
  const router = useRouter();
  const { event, user, viewer, photos, reactions, counts, now } = useGuest();
  const roll = useRollPicker();
  const tabs = useCvTabs("fotos");
  const shared = useSharedPhoto();
  const faceUi = useSmartAlbumUi(event.id);
  const { entries } = useUploadQueue(event.id, user.id);
  const used = useQueuedUsed(counts.mine, entries);
  const revealed = isRevealed(event, now) || viewer.host;
  const [times, setTimes] = useState<number[]>([]);
  useEffect(() => {
    let live = true;
    void myPoseTimes(event, user.id, photos).then((t) => { if (live) setTimes(t); });
    return () => { live = false; };
  }, [event, user.id, photos, counts.mine]);
  const takenAt = times.length ? times.map((t) => hhmm(t, event.timezone)) : Array.from({ length: used }, () => "");
  const all = useMemo(() => visiblePhotos(event, photos, viewer, now), [event, photos, viewer, now]);
  const mine = useMemo(() => photos.filter((p) => p.authorId === user.id && p.status !== "removida" && p.uploadStatus === "pronta").sort((a, b) => a.createdAt - b.createdAt), [photos, user.id]);
  const [faceIds, setFaceIds] = useState<string[]>([]);
  const facePhotos = useMemo(() => faceIds.map((id) => all.find((p) => p.id === id)).filter((p): p is Photo => Boolean(p)), [faceIds, all]);
  const list = useMemo(() => (revealed ? [...mine, ...facePhotos.filter((p) => !mine.includes(p))] : []), [revealed, mine, facePhotos]);
  const urls = usePhotoUrls(list, "thumb");
  const openPhoto = shared.openId ? list.find((p) => p.id === shared.openId) : undefined;
  const fullUrls = usePhotoUrls(openPhoto ? [openPhoto] : [], "full");
  const [note, setNote] = useState<string>();

  const toCv = (p: Photo): CvPhoto => ({
    id: p.id, thumb: urls[p.id] ?? "", full: fullUrls[p.id] ?? urls[p.id] ?? "", author: firstName(p.authorName), avatar: initialOf(p.authorName),
    pose: poseLabel(p, all, event), stamp: printStamp(photoMoment(p), event.timezone), moment: p.moment, caption: p.caption,
    likes: reactions.filter((r) => r.photoId === p.id).length, comments: 0, liked: reactions.some((r) => r.photoId === p.id && r.authorId === user.id),
  });
  // a foto aberta anda dentro do grupo de onde saiu (as minhas, ou as em que apareço)
  const group = openPhoto && mine.includes(openPhoto) ? mine : facePhotos;
  const idx = openPhoto ? group.indexOf(openPhoto) : -1;
  const live = eventStatus(event, now) === "ativo";
  const canShoot = live && shotsLeft(event, used) !== 0;

  async function onReact(photoId: string, kind: ReactionKind) {
    if (!event.reactionsEnabled) { setNote("O anfitrião desligou as reações deste evento."); return; }
    const before = reactions.find((r) => r.photoId === photoId && r.authorId === user.id);
    if (!(await reactOptimistic(repos, event, photoId, user.id, kind, now, before))) setNote("Não deu para registrar a reação. Tente de novo.");
  }

  const render = (face: { state: FaceState; ids: string[] } | null) => {
    return (
      <CvFotos
        tabs={tabs} revealLine={revealShort(event, isRevealed(event, now), now)} revealed={revealed} guardada={!isRevealed(event, now)}
        used={used} total={event.shotsPerPerson} takenAt={takenAt} mine={revealed ? mine.map(toCv) : []}
        face={face ? { state: face.state, photos: facePhotos.map(toCv), onSetup: () => router.push(`/e/${event.code}/minhas-fotos`) } : null}
        onOpen={shared.open} onRoll={roll.open} canShoot={canShoot} initial={initial}
        extra={<div style={{ marginTop: "var(--space-5)" }}>
          {faceUi && (
            <div className="cv-list" style={{ marginBottom: "var(--space-4)" }}>
              <Link href={`/e/${event.code}/minhas-fotos`} className="cv-row rv-press" data-tab="fotos">
                <span className="cv-row__icon"><IcRosto /></span>
                <span className="cv-row__text"><span>Minhas Fotos</span><small>Favoritas e as fotos em que você aparece</small></span>
                <span className="cv-row__chev"><IcSeta /></span>
              </Link>
            </div>
          )}
          <WhatsappOptIn variant="compacta" eventId={event.id} revealed={revealed} />{note && <p className="cv-sub" role="status">{note}</p>}</div>}
      />
    );
  };

  return (
    <>
      {faceUi ? <FaceSegment onIds={setFaceIds}>{render}</FaceSegment> : render(null)}
      {openPhoto && (
        <CvFotoAberta
          photo={toCv(openPhoto)} position={`${idx + 1} de ${group.length}`}
          reactions={reactionItems(openPhoto.id, reactions, user.id).map((r) => ({ kind: r.id, label: r.label, count: r.count, mine: Boolean(r.on) }))}
          onClose={shared.close} onPrev={idx > 0 ? () => shared.go(group[idx - 1].id) : undefined} onNext={idx < group.length - 1 ? () => shared.go(group[idx + 1].id) : undefined}
          onReact={(k) => void onReact(openPhoto.id, k as ReactionKind)}
          onDownload={canDownloadOriginal(event, { host: viewer.host, userId: user.id }, openPhoto) ? () => void downloadPhoto(repos, openPhoto).then((ok) => setNote(ok ? "Foto baixada." : "Não deu para baixar essa foto. Tente de novo."), () => setNote("Não deu para baixar essa foto. Tente de novo.")) : undefined}
        />
      )}
    </>
  );
}
