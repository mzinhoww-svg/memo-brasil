"use client";
/* Camera-embalagem.html (passo 1): mesmo markup e classes da referência; dados reais por props (padrão = desenho). */
import { WRAPS, WRAP_INFO, type Wrap } from "@/domain/options";
import { Cam3D } from "@/components/revela/Cam3D";
import { CamRecorte } from "@/components/revela/CamRecorte";
import { WizardSheet } from "../WizardSheet";

export interface CameraEmbalagemProps {
  wrap?: Wrap; busy?: boolean;
  onPick?: (w: Wrap) => void; onBack?: () => void; onNext?: () => void;
}

export function CameraEmbalagem({ wrap = "casamento", busy, onPick, onBack, onNext }: CameraEmbalagemProps = {}) {
  const info = WRAP_INFO[wrap];
  return (
    <WizardSheet step={1} title="Escolha a câmera" caption="Ela aparece no convite e na tela de cada convidado." onBack={onBack} onNext={onNext} busy={busy}>
      <div className="wz-palco wz-camera" data-fase="guardada">
        <Cam3D src={`/revela/turma/landing-${wrap}.webp`} alt={`Câmera com embalagem ${info.label}`} width={250} flip />
        <b>{info.label}</b>
        <span>{info.blurb}</span>
      </div>
      <div className="rv-wraps" role="radiogroup" aria-label="Embalagem">
        {WRAPS.map((w) => (
          <button key={w} type="button" role="radio" aria-checked={w === wrap} className={`rv-wrap${w === wrap ? " rv-wrap--on" : ""}`} onClick={() => onPick?.(w)}>
            <span className="rv-wrap__sw"><CamRecorte wrap={w} /></span>
            {WRAP_INFO[w].label}
          </button>
        ))}
      </div>
    </WizardSheet>
  );
}
