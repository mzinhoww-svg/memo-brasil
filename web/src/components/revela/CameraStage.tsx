import { WRAP_INFO, wrapOf, type CameraStyle } from "@/domain/options";
import { pelucia } from "./pelucia";

/** Câmera do evento em destaque: a pelúcia da embalagem. O nome do evento vai no título da tela, não na câmera. */
export function CameraStage({ wrap, priority = false, label, className, name }: { wrap?: CameraStyle | null; priority?: boolean; label?: string; className?: string; name?: string }) {
  const w = wrapOf(wrap);
  return (
    <div className={`rvl-stagebox ${className ?? ""}`} data-wrap={w}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pelúcia da turma, WebP até 60 KB */}
      <img src={pelucia(w)} width={560} height={455} alt={label ?? `Câmera ${WRAP_INFO[w].label}${name ? ` de ${name}` : ""}`} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : "auto"} />
    </div>
  );
}
