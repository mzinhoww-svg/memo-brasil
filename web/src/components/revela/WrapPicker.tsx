"use client";

import { CamRecorte } from "./CamRecorte";
import { WRAPS, WRAP_INFO, wrapOf, type CameraStyle, type Wrap } from "@/domain/options";

/** Seletor das 4 embalagens: amostras de material (a textura impressa), não bolinhas de cor. */
export function WrapPicker({ value, onChange, disabled }: { value: CameraStyle | null | undefined; onChange: (w: Wrap) => void; disabled?: boolean }) {
  const current = wrapOf(value);
  return (
    <div className="rvl-wraps" role="radiogroup" aria-label="Embalagem da câmera">
      {WRAPS.map((w) => (
        <button
          key={w}
          type="button"
          role="radio"
          aria-checked={current === w}
          disabled={disabled}
          className="rvl-wrap"
          onClick={() => onChange(w)}
        >
          <span className="rvl-wrap__sw" aria-hidden="true"><CamRecorte wrap={w} /></span>
          {WRAP_INFO[w].label}
        </button>
      ))}
    </div>
  );
}
