"use client";

import dynamic from "next/dynamic";
import { isRevealed } from "@/domain/event";
import { useGuest } from "@/features/events/guest-context";
import { momentStates, revealShort } from "@/features/guest/format";
import { useCvTabs } from "@/features/convidado/tabs";
import { useSmartBack } from "@/lib/smart-back";
import { CvProgramacao } from "@/revela/convidado/CvProgramacao";
import { useDirecaoConvidado } from "@/revela/convidado/flag";

// tela antiga: só abre em dev com ?direcao=atual, fora do pacote inicial
const ConvidadoProgramacao = dynamic(() => import("@/revela/screens/ConvidadoProgramacao").then((m) => m.ConvidadoProgramacao));

/** 23f · Programação (empilhada sobre a Festa) */
export default function Programacao() {
  const { event, now } = useGuest();
  const href = `/e/${event.code}/agora`;
  const back = useSmartBack(href);
  const direcao = useDirecaoConvidado();
  const tabs = useCvTabs("festa");
  const place = event.place || "Local a combinar";
  if (!direcao) return <ConvidadoProgramacao place={place} address="" moments={momentStates(event, now)} onBack={back} />;
  return <CvProgramacao place={place} moments={momentStates(event, now)} sub={revealShort(event, isRevealed(event, now), now)} back={{ href, onBack: back, label: "Voltar à Festa" }} tabs={tabs} />;
}
