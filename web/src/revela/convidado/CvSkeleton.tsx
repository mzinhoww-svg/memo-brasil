import "./convidado.css";
import type { CSSProperties } from "react";

/**
 * Esqueleto das telas da direção nova: mesma moldura do `CvScreen` (título grande, blocos, abas flutuantes), então nada
 * pula quando o conteúdo chega. Sem "use client": serve em loading.tsx. Brilho de `.rv-skeleton`, parado com movimento reduzido.
 */
export type CvSkeletonVariant = "festa" | "fotos" | "voce";

function Bone({ w = "100%", h, r = "var(--radius-md)", style }: { w?: CSSProperties["width"]; h: CSSProperties["height"]; r?: string; style?: CSSProperties }) {
  return <span className="rv-skeleton" style={{ display: "block", width: w, height: h, borderRadius: r, ...style }} />;
}

export function CvSkeleton({ variant, label = "Carregando" }: { variant: CvSkeletonVariant; label?: string }) {
  return (
    <div className="cv" role="status" aria-label={label} aria-busy="true">
      <div className="cv-scroll" style={{ overflow: "hidden" }}>
        <div className="cv-head">
          {variant === "festa" && <Bone w={150} h={13} r="4px" />}
          <Bone w={variant === "festa" ? "62%" : "38%"} h={40} r="8px" style={{ marginTop: "var(--space-2)" }} />
          <Bone w={140} h={16} r="4px" style={{ marginTop: "var(--space-3)" }} />
          {variant === "fotos" && <Bone w={170} h={16} r="4px" style={{ marginTop: "var(--space-2)" }} />}
        </div>
        {variant === "festa" && (
          <>
            <Bone h={330} r="var(--radius-lg)" />
            <Bone h={88} r="var(--radius-lg)" style={{ marginTop: "var(--space-3)" }} />
            <Bone h={64} r="var(--radius-lg)" style={{ marginTop: "var(--space-3)" }} />
          </>
        )}
        {variant === "fotos" && (
          <>
            <Bone h={44} />
            <div className="cv-grid" style={{ marginTop: "var(--space-5)" }}>
              {Array.from({ length: 9 }, (_, i) => <Bone key={i} h={0} r="var(--radius-print)" style={{ paddingBottom: "calc(133% + 22px)" }} />)}
            </div>
          </>
        )}
        {variant === "voce" && (
          <>
            <Bone h={88} r="var(--radius-lg)" />
            <Bone h={66} r="var(--radius-lg)" style={{ marginTop: "var(--space-3)" }} />
            <Bone w={70} h={14} r="4px" style={{ margin: "var(--space-6) 0 var(--space-2) var(--space-4)" }} />
            <Bone h={168} r="var(--radius-lg)" />
            <Bone w={90} h={14} r="4px" style={{ margin: "var(--space-6) 0 var(--space-2) var(--space-4)" }} />
            <Bone h={168} r="var(--radius-lg)" />
          </>
        )}
      </div>
      <div className="cv-bar" aria-hidden="true">
        <div className="cv-tabs" />
      </div>
    </div>
  );
}

/** Qual esqueleto serve para o caminho atual do convidado. */
export function cvSkeletonFor(path: string): CvSkeletonVariant {
  if (/\/(minhas|minhas-fotos)(\/|$)/.test(path)) return "fotos";
  if (/\/voce(\/|$)/.test(path)) return "voce";
  return "festa";
}
