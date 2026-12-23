"use client";
/* Prévia do popup de oferta em /dev/revela/Popup-oferta?caso=presente|cheio|limite, com números de exemplo. No app eles vêm do banco. */
import { useState } from "react";
import { PopupOferta as Popup } from "@/features/billing/PopupOferta";
import type { UpsellOffer } from "@/features/billing/types";
import { fotosDoEvento, textosDoPopup } from "@/features/billing/upsell-copy";
import { PagamentoResumo } from "./PagamentoResumo";
import { PainelResumo } from "./PainelResumo";

const DE_50 = { code: "ate50", amountCents: 990, maxGuests: 50, maxShots: 36 };
const DE_150 = { code: "ate150", amountCents: 2990, maxGuests: 150, maxShots: 36 };
const CASOS = {
  presente: { offer: { kind: "antes_de_pagar", from: DE_50, to: { ...DE_150, amountCents: 1990, listCents: 2990 }, laterCents: 2000, gift: true, expiresAt: "2026-12-26T13:00:00Z" }, camera: "aniversario" },
  cheio: { offer: { kind: "antes_de_pagar", from: DE_50, to: DE_150, laterCents: 2000 }, camera: "casamento" },
  limite: { offer: { kind: "limite", current: { maxGuests: 10, maxShots: 10 }, from: DE_50, to: { ...DE_150, amountCents: 2392, listCents: 2990 }, laterCents: 2000, gift: false, expiresAt: "2026-12-26T00:00:00Z" }, camera: "aniversario" },
} satisfies Record<string, { offer: UpsellOffer; camera: string }>;

export function PopupOferta({ caso = "presente" }: { caso?: string } = {}) {
  const [aberto, setAberto] = useState(true);
  const [busy, setBusy] = useState(false);
  const { offer, camera } = caso === "cheio" || caso === "limite" ? CASOS[caso] : CASOS.presente;
  const fechar = () => setAberto(false);
  return (
    <>
      {/* fundo de enfeite: fora do foco e dos medidores, que têm as telas dele à parte */}
      <div inert={aberto}>
        {offer.kind === "limite"
          ? <PainelResumo name="15 anos da Duda" gauge={{ label: "Lugares usados", text: "10 de 10", pct: 100, warn: true }} />
          : <PagamentoResumo planName="Até 50 convidados" caption="36 poses cada" price="R$ 9,90" priceExact="R$ 9,90" eventName="15 anos da Duda" cam={`/revela/turma/landing-${camera}.webp`} />}
      </div>
      {aberto && <Popup textos={textosDoPopup(offer, "America/Sao_Paulo")} fotos={fotosDoEvento(camera, "festa")} busy={busy} onAccept={() => setBusy(true)} onStay={fechar} />}
    </>
  );
}
