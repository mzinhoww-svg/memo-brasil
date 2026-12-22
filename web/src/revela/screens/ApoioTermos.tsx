"use client";
/* Apoio-termos: casca do site; dados reais por props (padrão = desenho). */
import { CascaSite } from "@/components/revela/CascaSite";

export interface LegalBlockSection { title: string; blocks: (string | string[])[] }
export const TERMOS_REF: LegalBlockSection[] = [
  { title: "O que guardamos", blocks: ["Seu nome, as fotos que você tira e, se você quiser, seu e-mail para o aviso de revelação."] },
  { title: "Quem vê suas fotos", blocks: ["Ninguém antes da revelação. Depois, os convidados do evento, se o anfitrião deixar o feed aberto."] },
  { title: "Por quanto tempo", blocks: ["As fotos ficam 90 dias depois do fim da festa. Você pode apagar seus dados a qualquer momento em Você."] },
  { title: "Fale com a gente", blocks: ["privacidade@revela.app"] },
];

export interface ApoioTermosProps {
  tab?: "terms" | "privacy"; stamp?: string; note?: string; sections?: LegalBlockSection[];
  onBack?: () => void; onTab?: (tab: "terms" | "privacy") => void;
}

export function ApoioTermos({ tab = "privacy", stamp = "Atualizado em 9 de novembro de 2026", note, sections = TERMOS_REF, onBack, onTab }: ApoioTermosProps = {}) {
  const seg = (k: "terms" | "privacy") => (onTab ? { role: "tab" as const, tabIndex: 0, "aria-selected": tab === k, style: { cursor: "pointer" }, onClick: () => onTab(k), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTab(k); } } } : {});
  const abas = (
    <div className="seg site-abas" role={onTab ? "tablist" : undefined} aria-label="Documento">
      <span className={tab === "terms" ? "on" : ""} {...seg("terms")}>Termos</span>
      <span className={tab === "privacy" ? "on" : ""} {...seg("privacy")}>Privacidade</span>
    </div>
  );
  return (
    <CascaSite titulo={tab === "terms" ? "Termos" : "Privacidade"} pose="noite" onBack={onBack} lado={abas}>
      <p className="rv-stamp">{stamp}</p>
      <div className="legal" role="region" aria-label="Texto do documento">
        {note && <p role="note">{note}</p>}
        {sections.map((sec) => (
          <div key={sec.title}>
            <h2>{sec.title}</h2>
            {sec.blocks.map((blk, i) => Array.isArray(blk) ? <ul key={i}>{blk.map((li) => <li key={li}>{li}</li>)}</ul> : <p key={i} style={i ? { marginTop: "10px" } : undefined}>{blk}</p>)}
          </div>
        ))}
      </div>
    </CascaSite>
  );
}
