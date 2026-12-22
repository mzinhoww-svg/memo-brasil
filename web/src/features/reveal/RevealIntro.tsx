"use client";

import { useEffect, useMemo } from "react";
import { visiblePhotos } from "@/domain/photo";
import { usePhotoUrls } from "@/features/app/hooks";
import { useGuest } from "@/features/events/guest-context";
import { firstName, photoMoment, printDate } from "@/features/feed/format";
import { hhmm, stampDay } from "@/features/guest/format";
import { abrirAsFotos, guardarPrimeiras } from "./primeiras";
import { FeedAviso } from "@/revela/screens/FeedAviso";
import { FeedRevelou } from "@/revela/screens/FeedRevelou";

/** "As 418 fotos de Ana & Leo estão prontas. 27 são suas." com singular e sem "0 são suas". */
export function revealText(title: string, total: number, mine: number, where: "prontas" | "na festa"): string {
  if (total === 0) return `Ninguém fotografou em ${title}.`;
  const head = where === "prontas"
    ? `${total === 1 ? "A foto" : `As ${total.toLocaleString("pt-BR")} fotos`} de ${title} ${total === 1 ? "está pronta" : "estão prontas"}.`
    : `${total === 1 ? "A foto" : `As ${total.toLocaleString("pt-BR")} fotos`} de ${title} ${total === 1 ? "está" : "estão"} na Festa.`;
  const own = mine === 0 ? "" : mine === total ? (total === 1 ? " Ela é sua." : " Todas são suas.") : ` ${mine === 1 ? "1 é sua" : `${mine.toLocaleString("pt-BR")} são suas`}.`;
  return head + own;
}

/** 24b (a notificação) e 24c (Revelou.) com as fotos e contagens reais do evento. */
export function RevealIntro({ stage, onOpen, onTurn }: { stage: "aviso" | "revelou"; onOpen: () => void; onTurn?: () => void }) {
  const { event, user, viewer, now, photos, counts } = useGuest();
  const picks = useMemo(() => {
    const all = visiblePhotos(event, photos, viewer, now).sort((a, b) => photoMoment(b) - photoMoment(a));
    const own = all.find((p) => p.authorId === user.id);
    const others = all.filter((p) => p.id !== own?.id && p.authorId !== user.id).slice(0, own ? 2 : 3);
    return [...(own ? [own] : []), ...others]; // a da própria pessoa é a primeira a surgir
  }, [event, photos, viewer, now, user.id]);
  const urls = usePhotoUrls(picks);
  const cena = stage === "revelou", ids = picks.map((p) => p.id).join();
  // a lista por baixo já se arruma com as três na frente, enquanto a cena cobre a tela
  useEffect(() => { if (cena && ids) guardarPrimeiras(event.code, ids.split(",")); }, [cena, ids, event.code]);
  const at = event.revealedAt ?? event.revealAt ?? now;
  if (stage === "aviso") {
    return <FeedAviso stamp={stampDay(at, event.timezone)} time={hhmm(now, event.timezone)} body={revealText(event.title, counts.total, counts.mine, "na festa")} background={urls[picks[0]?.id ?? ""]} onOpen={onOpen} />;
  }
  return (
    <FeedRevelou
      stamp={`${stampDay(at, event.timezone)} · ${hhmm(at, event.timezone)}`} text={revealText(event.title, counts.total, counts.mine, "prontas")} vazia={counts.total === 0} onOpen={() => void abrirAsFotos(picks.map((p) => p.id), onOpen)} onSkip={onOpen} onTurn={onTurn}
      prints={picks.filter((p) => urls[p.id]).map((p) => ({ id: p.id, src: urls[p.id], stampLeft: printDate(photoMoment(p), event.timezone), stampRight: p.authorId === user.id ? "você" : firstName(p.authorName) }))}
    />
  );
}
