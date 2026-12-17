"use client";

import Link from "next/link";
import { useMemo } from "react";
import { endAt, retrospectiveOpen } from "@/domain/event";
import { visiblePhotos } from "@/domain/photo";
import { useGuest } from "@/features/events/guest-context";
import { retroHeadline, retrospective } from "@/features/feed/retro";
import { stampDay } from "@/features/guest/format";
import { useSmartBack } from "@/lib/smart-back";
import dynamic from "next/dynamic";
import { useCvTabs } from "@/features/convidado/tabs";
import { CvRetroFechada, CvRetrospectiva } from "@/revela/convidado/CvRetrospectiva";
import { useDirecaoConvidado } from "@/revela/convidado/flag";

// tela antiga: só abre em dev com ?direcao=atual, fora do pacote inicial
const FeedRetrospectiva = dynamic(() => import("@/revela/screens/FeedRetrospectiva").then((m) => m.FeedRetrospectiva));

/** 24h · Retrospectiva: abre depois da revelação, com os números reais do evento. */
export default function Retrospectiva() {
  const { event, viewer, now, photos, reactions } = useGuest();
  const href = `/e/${event.code}/agora`;
  const back = useSmartBack(href);
  const direcao = useDirecaoConvidado();
  const tabs = useCvTabs("festa");
  const cvBack = { href, onBack: back, label: "Voltar à Festa" };
  const open = retrospectiveOpen(event, now, viewer.host);
  // o anfitrião vê os números do evento todo (menos fotos removidas); o convidado, só as fotos que já pode ver
  const shown = useMemo(
    () => (viewer.host ? photos.filter((p) => p.status !== "removida") : visiblePhotos(event, photos, viewer, now)),
    [event, photos, viewer, now],
  );
  const data = useMemo(() => retrospective(shown, reactions, { tz: event.timezone || "America/Cuiaba", shotsPerPerson: event.shotsPerPerson, window: { start: event.startAt, end: endAt(event) } }),
    [shown, reactions, event]);

  if (!open && direcao) return <CvRetroFechada back={cvBack} tabs={tabs} href={href} />;
  if (!open) {
    return (
      <div className="scr">
        <div className="safe">
          <h1 className="rv-title-lg">A retrospectiva ainda não abriu.</h1>
          <p className="rv-body muted" style={{ margin: "10px 0 16px" }}>Ela abre quando as fotos forem reveladas.</p>
          <Link href={`/e/${event.code}/agora`} className="rv-btn rv-btn--block rv-btn--primary" onClick={(e) => { e.preventDefault(); back(); }}>Voltar</Link>
        </div>
      </div>
    );
  }
  const year = new Intl.DateTimeFormat("pt-BR", { timeZone: event.timezone || "America/Cuiaba", year: "numeric" }).format(new Date(event.startAt));
  const stamp = `${stampDay(event.startAt, event.timezone)} ${year}`;
  const headline = retroHeadline(event.category, shown.length);
  if (direcao) return <CvRetrospectiva stamp={stamp} headline={headline} tiles={data.tiles} bars={data.bars} shooters={data.shooters} back={cvBack} tabs={tabs} />;
  return (
    <FeedRetrospectiva
      backHref={`/e/${event.code}/agora`} onBack={back} stamp={`${stampDay(event.startAt, event.timezone)} ${year}`}
      headline={retroHeadline(event.category, shown.length)}
      tiles={data.tiles} bars={data.bars} shooters={data.shooters}
    />
  );
}
