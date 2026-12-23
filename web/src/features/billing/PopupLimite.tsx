"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PopupOferta } from "./PopupOferta";
import { fotosDoEvento, textosDoPopup } from "./upsell-copy";
import { useUpsell } from "./useUpsell";

/** Só ao abrir o painel: se a festa enche com ele já em uso, o popup fica para a próxima visita e não interrompe. */
const ABERTURA_MS = 8_000;

export interface PopupLimiteProps {
  eventId: string;
  /** O grátis encheu e o plano maior ainda pode ser comprado; o banco confere de novo. */
  quando: boolean;
  timezone: string;
  cameraStyle: string;
  category: string;
}

/** "A câmera encheu!", no painel: uma vez por evento. X e Esc só fecham; os dois botões abrem o pagamento do plano. */
export function PopupLimite({ eventId, quando, timezone, cameraStyle, category }: PopupLimiteProps) {
  const router = useRouter();
  const [abrindo, setAbrindo] = useState(true);
  useEffect(() => { const t = setTimeout(() => setAbrindo(false), ABERTURA_MS); return () => clearTimeout(t); }, []);
  const { offer, busy, error, stay, go } = useUpsell(eventId, "limite", quando && abrindo);
  if (!offer) return null;
  // Botões com `replace`, e não links como na spec: a folha pôs uma entrada no histórico, e o pagamento ocupa o lugar dela para um só
  // voltar cair no painel. `de=presente` faz o voltar da tela de pagamento vir para cá também.
  const pagar = (plano: string) => () => router.replace(`/painel/${encodeURIComponent(eventId)}/checkout-validapay?plano=${encodeURIComponent(plano)}&de=presente`);
  return (
    <PopupOferta textos={textosDoPopup(offer, timezone)} fotos={fotosDoEvento(cameraStyle, category)} busy={busy} error={error} onStay={stay}
      onAccept={() => go("aceitou", pagar(offer.to.code))} onSecondary={() => go("ficou", pagar(offer.from.code))} />
  );
}
