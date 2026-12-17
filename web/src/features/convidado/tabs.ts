"use client";
import { eventStatus, shotsLeft } from "@/domain/event";
import { useGuest } from "@/features/events/guest-context";
import { useQueuedUsed, useUploadQueue } from "@/features/photos/upload-queue-provider";
import type { CvTab, CvTabBarProps } from "@/revela/convidado/CvShell";

/** Abas reais do convidado (Festa · Fotos · Você) e o obturador enquanto a festa rola, com as poses que restam contando a fila. */
export function useCvTabs(current: CvTab): CvTabBarProps {
  const { event, user, counts, now } = useGuest();
  const { entries } = useUploadQueue(event.id, user.id);
  const used = useQueuedUsed(counts.mine, entries);
  const base = `/e/${event.code}`;
  const live = eventStatus(event, now) === "ativo";
  return {
    current,
    hrefs: { festa: `${base}/agora`, fotos: `${base}/minhas`, voce: `${base}/voce` },
    camera: live ? { href: `${base}/postar`, poses: shotsLeft(event, used) } : null,
  };
}
