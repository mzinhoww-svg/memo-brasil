"use client";

import { useState } from "react";
import { Button, Sheet } from "@/components/revela";
import { endAt, isRevealed, type MemoEvent } from "@/domain/event";
import { epochToZoned, zonedToEpoch } from "@/domain/reveal";
import { shortWhen } from "@/features/admin/panel-format";
import { useApp } from "@/features/app/provider";
import { FestaCampos } from "@/revela/screens/CameraData";
import { rescheduled, updateSchedule } from "./service";
import { WINDOW_ERROR_TEXT, longDay, resolveWindow, type WindowInput } from "./wizard-time";

const REASON = {
  "encerrado-com-fotos": "Este álbum já terminou e tem fotos. Não dá para mudar a data.",
  longe: WINDOW_ERROR_TEXT.longe,
  "revelacao-antes": "A revelação ficaria antes do fim da festa. Mude primeiro o dia em Revela.",
  inexistente: "Não achamos esse evento.",
} as const;

const windowOf = (e: MemoEvent): WindowInput => {
  const s = epochToZoned(e.startAt, e.timezone);
  return { date: s.date, start: s.time, end: epochToZoned(endAt(e), e.timezone).time, timezone: e.timezone };
};

/** Folha "Data da festa" de Ajustes: os campos do assistente, com o dia novo da revelação antes de salvar. */
export function DateSheet({ event, now, guests, onClose, onSaved }: { event: MemoEvent; now: number; guests: number; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const { repos, now: clock } = useApp();
  const tz = event.timezone;
  const [win, setWin] = useState<WindowInput>(() => windowOf(event));
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const w = resolveWindow(win, now);
  const startMs = zonedToEpoch(win.date, win.start, tz);
  const change = (patch: Partial<WindowInput>) => { setWin((x) => ({ ...x, ...patch })); setError(undefined); };
  const next = w.ok ? rescheduled(event, w.startMs, w.endMs, now) : undefined;
  const revealMoves = next && next.revealEnabled && next.revealAt !== null && !isRevealed(event, now) && next.revealAt !== event.revealAt;

  async function save() {
    const r = resolveWindow(win, clock());
    if (!r.ok) return setError(win.date ? WINDOW_ERROR_TEXT[r.error] : WINDOW_ERROR_TEXT["sem-dia"]);
    setBusy(true);
    try {
      const saved = await updateSchedule(repos, event.id, r, clock());
      if (!saved.ok) return setError(REASON[saved.reason]);
      await onSaved(`Data salva: ${shortWhen(saved.event.startAt, tz)}.`);
    } catch { setError("Não foi possível salvar. Tente de novo."); } finally { setBusy(false); }
  }

  return (
    <Sheet title="Data da festa" history onClose={onClose}
      footer={<div className="app-stack-sm">
        {error && <p className="rv-field-erro" role="alert">{error}</p>}
        <Button block disabled={busy} aria-busy={busy || undefined} onClick={() => void save()}>{busy ? "Salvando…" : "Salvar data"}</Button>
      </div>}>
      <FestaCampos
        date={win.date} start={win.start} end={win.end} minDate={epochToZoned(now, tz).date}
        dayLabel={Number.isFinite(startMs) ? longDay(startMs, tz, true) : "Escolha o dia"}
        endLabel={w.ok ? `${win.end} · ${longDay(w.endMs, tz)}` : win.end}
        onDate={(date) => change({ date })} onStart={(start) => change({ start })} onEnd={(end) => change({ end })}
      />
      {revealMoves && next.revealAt !== null && <p className="app-p app-muted" role="status">A revelação passa para {longDay(next.revealAt, tz)}, às {epochToZoned(next.revealAt, tz).time}.</p>}
      {guests > 0 && <p className="app-p app-muted">Quem já entrou continua. Mande o convite de novo com a data nova.</p>}
    </Sheet>
  );
}
