"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { isRevealed, retrospectiveOpen } from "@/domain/event";
import { photosAvailableUntil } from "@/domain/retention";
import { guestRanking } from "@/features/admin/service";
import { useAdmin } from "@/features/admin/context";
import { formatDate } from "@/features/app/hooks";
import { useApp } from "@/features/app/provider";
import { copyFor } from "@/features/app/copy";
import { plural } from "@/lib/plural";
import { backendMode } from "@/lib/supabase/env";
import { PainelDownloads } from "@/revela/screens/PainelDownloads";

/** Downloads (17h): álbum em ZIP, lista de convidados em CSV e a retrospectiva. */
export default function Downloads() {
  const router = useRouter();
  const { repos } = useApp();
  const { event, now, photos, participants } = useAdmin();
  const [progress, setProgress] = useState<{ done: number; total: number } | undefined>();
  const [result, setResult] = useState<string | undefined>();
  const [error, setError] = useState<string>();
  const [csvBusy, setCsvBusy] = useState(false);
  const count = photos.filter((p) => p.status !== "removida").length;
  const people = participants.filter((p) => p.userId !== event.hostId).length;
  const until = photosAvailableUntil(event);

  async function album() {
    if (progress) return;
    setResult(undefined);
    setError(undefined);
    setProgress({ done: 0, total: count });
    try {
      const { download, zipAlbum } = await import("@/features/admin/export"); // JSZip só entra quando alguém baixa
      const r = await zipAlbum(repos, event, photos, (done, total) => setProgress({ done, total }));
      if (r.saved === 0) { setError(`Nenhuma foto pôde ser incluída; ${r.missing} ausentes. Tente de novo.`); return; }
      download(r.blob, r.filename);
      setResult(copyFor(backendMode()).downloadsSaved(r.saved, r.missing));
    } catch {
      setError("Não foi possível preparar o álbum. Tente de novo.");
    } finally {
      setProgress(undefined);
    }
  }
  async function csv() {
    if (csvBusy) return;
    setError(undefined);
    setCsvBusy(true);
    try {
      const { download, guestsCsv } = await import("@/features/admin/export");
      download(new Blob([guestsCsv(await guestRanking(repos, event))], { type: "text/csv;charset=utf-8" }), `revela-${event.code}-convidados.csv`);
    } catch {
      setError("Não foi possível preparar a lista. Tente de novo.");
    } finally { setCsvBusy(false); }
  }

  // abre junto com a revelação; o texto diz o que falta quando ainda não abriu
  const retroOpen = retrospectiveOpen(event, now, false);
  const retroTile = retroOpen && count > 0 ? { desc: "Disponível agora", href: `/e/${event.code}/retrospectiva` }
    : retroOpen ? { desc: "Sem fotos ainda" }
    : isRevealed(event, now) ? { desc: "Abre quando o evento terminar" }
    : { desc: "Disponível depois da revelação" };
  const pct = progress ? Math.round((progress.done / Math.max(1, progress.total)) * 100) : undefined;
  return (
    <PainelDownloads
      zip={{ count: count.toLocaleString("pt-BR"), desc: "Vai tudo num arquivo ZIP, em alta e com o filme aplicado.", pct, progressText: progress ? `Preparando… ${pct}% (${progress.done} de ${progress.total})` : undefined, disabled: count === 0 }}
      csv={{ desc: `${people} ${plural(people, "pessoa", "pessoas")}, com nome, mesa e fotos tiradas. Abre no Excel.`, disabled: csvBusy }}
      retro={retroTile}
      message={error ? { text: error, error: true } : result ? { text: result } : undefined}
      note={until !== null ? `As fotos ficam disponíveis até ${formatDate(until)}. ${copyFor(backendMode()).downloadsNote}` : copyFor(backendMode()).downloadsNote}
      onBack={() => router.push(`/painel/${event.id}`)}
      onZip={() => void album()}
      onCsv={() => void csv()}
    />
  );
}
