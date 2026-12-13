"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { shotsLeft } from "@/domain/event";
import { useApp } from "@/features/app/provider";
import { useGuest } from "@/features/events/guest-context";
import { DEFAULT_FILM } from "@/domain/options";
import { fileToImage, renderPhoto } from "@/features/photos/capture";
import { postPhoto } from "@/features/photos/service";
import { useRollPicker } from "@/features/photos/roll-picker";
import { momentName } from "@/domain/moments";
import { ConvidadoPostar, type RoloEnvio } from "@/revela/screens/ConvidadoPostar";

/** 23d · Enviar do rolo: as fotos escolhidas no aparelho, com o mesmo filme, vão direto para o laboratório. */
export default function Rolo() {
  const router = useRouter();
  const { repos, now: clock } = useApp();
  const { event, user, participant, counts, refresh } = useGuest();
  const picker = useRollPicker();
  const base = `/e/${event.code}`;
  const left = shotsLeft(event, counts.mine);
  const cap = left === null ? picker.files.length : left;
  const urls = useMemo(() => picker.files.map((f) => URL.createObjectURL(f)), [picker.files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  const [on, setOn] = useState<boolean[]>([]);
  const init = useRef(false);
  useEffect(() => {
    if (picker.files.length && !init.current) { init.current = true; setOn(picker.files.map((_, i) => i < cap)); }
  }, [picker.files, cap]);
  useEffect(() => { if (!picker.files.length) router.replace(`${base}/minhas`); }, [picker.files.length, router, base]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  // status de cada foto e uma identidade fixa por arquivo: tentar de novo retoma a mesma foto, nunca duplica
  const [state, setState] = useState<(RoloEnvio | undefined)[]>([]);
  const ids = useRef<string[]>([]);
  const items = urls.map((src, i) => ({ src, on: !!on[i], state: state[i] }));
  const chosen = on.filter(Boolean).length;
  const sentCount = state.filter((x) => x === "ok").length;
  const pending = on.filter((x, i) => x && state[i] !== "ok").length;
  const done = chosen > 0 && pending === 0 && sentCount > 0;

  function toggle(i: number) {
    if (busy || state[i] === "ok") return;
    setError(undefined);
    setOn((cur) => {
      const next = [...cur];
      if (!next[i] && next.filter(Boolean).length >= cap) { setError(`Você tem ${cap} ${cap === 1 ? "pose" : "poses"} no rolo.`); return cur; }
      next[i] = !next[i];
      return next;
    });
  }
  const mark = (i: number, s: RoloEnvio | undefined) => setState((cur) => { const next = [...cur]; next[i] = s; return next; });
  async function send() {
    if (busy || !pending) return;
    setBusy(true); setError(undefined);
    const queue = picker.files.map((_, i) => i).filter((i) => on[i] && state[i] !== "ok");
    setState((cur) => { const next = [...cur]; for (const i of queue) next[i] = "fila"; return next; });
    let ok = 0;
    let stop = false;
    for (const i of queue) {
      if (stop) { mark(i, undefined); continue; }
      mark(i, "enviando");
      try {
        const f = picker.files[i];
        const img = await fileToImage(f);
        const data = await renderPhoto(img, img.naturalWidth, img.naturalHeight, event.filmLook ?? DEFAULT_FILM);
        ids.current[i] ??= crypto.randomUUID();
        const r = await postPhoto(repos, event, user, data, { moment: momentName(event.moments[0] ?? "Agora"), caption: "", tableLabel: participant?.tableLabel }, clock(), { photoId: ids.current[i], resume: false });
        if (r.ok) { ok++; mark(i, "ok"); continue; }
        mark(i, "erro");
        if (r.reason === "rolo" || r.reason === "encerrado" || r.reason === "bloqueado" || r.reason === "acesso") {
          stop = true;
          setError(r.reason === "rolo" ? "Seu rolo acabou." : r.reason === "encerrado" ? "O evento foi encerrado." : "Você não pode enviar fotos neste evento.");
        } else setError(r.reason === "rede" ? "Algumas fotos não subiram por falta de conexão. Toque para tentar de novo." : "Algumas fotos não subiram. Toque para tentar de novo.");
      } catch {
        mark(i, "erro");
        setError("Algumas fotos não subiram. Toque para tentar de novo.");
      }
    }
    await refresh();
    setBusy(false);
    if (ok === queue.length) window.setTimeout(() => { picker.clear(); router.push(`${base}/minhas`); }, 1600);
  }
  const enviando = state.findIndex((x) => x === "enviando");
  const total = chosen;
  const label = done ? `${sentCount === 1 ? "Foto enviada" : `${sentCount} fotos enviadas`} ✓`
    : busy ? `Enviando ${Math.min(sentCount + 1, total)} de ${total}…`
    : sentCount > 0 ? `Enviar ${pending === 1 ? "a que faltou" : `as ${pending} que faltaram`}`
    : undefined;
  const status = done ? "Pronto! Elas estão guardadas até a revelação."
    : busy ? `${sentCount} de ${total} enviadas${enviando >= 0 ? ". Não feche esta tela." : ""}`
    : sentCount > 0 ? `${sentCount} de ${total} enviadas` : undefined;
  return (
    <>
      <ConvidadoPostar perPerson={event.shotsPerPerson} cap={cap} items={items} busy={busy} done={done} sendLabel={label} status={status} onToggle={toggle} onSend={() => void send()} onClose={() => { if (busy) return; picker.clear(); router.push(`${base}/minhas`); }} />
      {error && <p className="rv-field-erro rv-toast-in" role="alert" style={{ position: "fixed", left: 20, right: 20, bottom: 84, textAlign: "center", zIndex: 40 }}>{error}</p>}
    </>
  );
}
