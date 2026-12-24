"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { eventStatus, isRevealed, retrospectiveOpen, shotsLeft } from "@/domain/event";
import { useNow } from "@/features/app/hooks";
import { useGuest } from "@/features/events/guest-context";
import { HostBar } from "@/features/feed/HostBar";
import { countdown, hhmm, momentStates, revealShort, stampDay } from "@/features/guest/format";
import { isPending } from "@/features/photos/upload-queue";
import { useQueuedUsed, useUploadQueue } from "@/features/photos/upload-queue-provider";
import { WhatsappOptIn } from "@/features/whatsapp/WhatsappOptIn";
import { CvAgendaSheet, agendaResumo } from "@/revela/convidado/CvAgenda";
import { CvFestaLab } from "@/revela/convidado/CvFesta";
import { IcSeta } from "@/revela/convidado/icons";
import { useCvTabs } from "./tabs";

/** Aviso do anfitrião em vigor (mesma regra do feed). */
export function useNotice(): string | undefined {
  const { event, now } = useGuest();
  const n = event.notice as ({ text: string; expiresAt?: number | null; startsAt?: number | null } | null | undefined);
  if (!n) return undefined;
  if (n.expiresAt && n.expiresAt <= now) return undefined;
  if (n.startsAt && n.startsAt > now) return undefined;
  return n.text;
}

/** Programação: linha na Festa que abre a gaveta (único caminho). */
export function useAgenda() {
  const { event, now } = useGuest();
  const [open, setOpen] = useState(false);
  const moments = useMemo(() => momentStates(event, now), [event, now]);
  const live = eventStatus(event, now) === "ativo";
  return {
    resumo: live ? agendaResumo(moments) : undefined,
    onAgenda: () => setOpen(true),
    sheet: open ? <CvAgendaSheet place={event.place || undefined} moments={moments} onClose={() => setOpen(false)} /> : null,
  };
}

/** Festa antes da revelação, com dados reais. */
export function FestaLab() {
  const { event, user, counts, participants } = useGuest();
  const now = useNow(1000);
  const { entries } = useUploadQueue(event.id, user.id);
  const used = useQueuedUsed(counts.mine, entries);
  const left = shotsLeft(event, used);
  const ms = event.revealEnabled && event.revealAt ? event.revealAt - now : null;
  const tabs = useCvTabs("festa");
  const agenda = useAgenda();
  const notice = useNotice();
  const live = eventStatus(event, now) === "ativo";
  return (
    <>
      <CvFestaLab
        stamp={stampDay(event.startAt, event.timezone)} title={event.title} live={live} startsAt={now < event.startAt ? hhmm(event.startAt, event.timezone) : undefined} revealLine={revealShort(event, false, now)}
        notice={notice} agenda={agenda.resumo} onAgenda={agenda.onAgenda}
        tabs={{ ...tabs, camera: left === 0 ? null : tabs.camera }}
        hostBar={<HostBar />}
        photos={counts.total} guests={Math.max(participants.length, 1)} countdown={ms === null || ms <= 0 ? null : countdown(ms)}
        poses={left} total={event.shotsPerPerson} queue={entries.filter(isPending).length}
        extra={ms !== null && ms > 0 ? <WhatsappOptIn variant="compacta" eventId={event.id} /> : undefined}
      />
      {agenda.sheet}
    </>
  );
}

/** Linha da retrospectiva na Festa revelada. */
export function RetroRow() {
  const { event, now } = useGuest();
  if (!retrospectiveOpen(event, now, false) || !isRevealed(event, now)) return null;
  return (
    <div className="cv-list" style={{ marginTop: "var(--space-3)" }}>
      <Link href={`/e/${event.code}/retrospectiva`} className="cv-row rv-press">
        <span className="cv-row__text"><span>Ver a retrospectiva</span><small>Os números de quem fotografou o quê</small></span>
        <span className="cv-row__chev"><IcSeta /></span>
      </Link>
    </div>
  );
}
