"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { usePhotoUrls } from "@/features/app/hooks";
import { shotsLeft } from "@/domain/event";
import { useGuest } from "@/features/events/guest-context";
import { hhmm } from "@/features/guest/format";
import { myPoseTimes } from "@/features/photos/pose-times";
import { useRollPicker } from "@/features/photos/roll-picker";
import { WhatsappOptIn } from "@/features/whatsapp/WhatsappOptIn";
import { FotosAba } from "@/features/convidado/FotosAba";
import { useDirecaoConvidado } from "@/revela/convidado/flag";
// tela antiga: só abre em dev com ?direcao=atual, fora do pacote inicial
const ConvidadoMinhas = dynamic(() => import("@/revela/screens/ConvidadoMinhas").then((m) => m.ConvidadoMinhas));

/** Fotos (P3) na direção nova; 23c · Minhas poses na atual. */
export default function Minhas() {
  const direcao = useDirecaoConvidado();
  return direcao ? <FotosAba /> : <MinhasAtual />;
}

function MinhasAtual() {
  const { event, user, photos, counts, revealStatus } = useGuest();
  const roll = useRollPicker();
  const [times, setTimes] = useState<number[]>([]);
  useEffect(() => {
    let live = true;
    void myPoseTimes(event, user.id, photos).then((t) => { if (live) setTimes(t); });
    return () => { live = false; };
  }, [event, user.id, photos, counts.mine]);
  const taken = times.length ? times.map((t) => hhmm(t, event.timezone)) : Array.from({ length: counts.mine }, () => "");
  // depois da revelação a pessoa vê as próprias fotos (miniaturas), na ordem das poses; antes, só o papel de espera
  const revealed = revealStatus !== "pendente";
  const mine = useMemo(() => photos.filter((p) => p.authorId === user.id && p.status !== "removida" && p.uploadStatus === "pronta").sort((a, b) => a.createdAt - b.createdAt), [photos, user.id]);
  const urls = usePhotoUrls(revealed ? mine : [], "thumb");
  const thumbs = revealed ? mine.map((p) => urls[p.id]) : undefined;
  return <ConvidadoMinhas code={event.code} left={shotsLeft(event, counts.mine)} total={event.shotsPerPerson} taken={taken} thumbs={thumbs} revealed={revealed} onPickRoll={roll.open} extra={<WhatsappOptIn variant="compacta" eventId={event.id} revealed={revealed} />} />;
}
