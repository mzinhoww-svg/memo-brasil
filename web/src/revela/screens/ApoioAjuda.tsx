"use client";
/* Apoio-ajuda: casca do site; dados reais por props (padrão = desenho). */
import { CascaSite } from "@/components/revela/CascaSite";
import { Icon } from "@/components/revela/Icon";

export interface FaqView { id: string; q: string; a: string }
export const FAQ_REF: FaqView[] = [
  { id: "app", q: "Os convidados precisam baixar app?", a: "Não. Eles apontam a câmera do celular para o QR e a câmera do evento abre no navegador." },
  { id: "fotos", q: "Quando as fotos aparecem?", a: "" },
  { id: "plano", q: "Posso trocar de plano depois?", a: "" },
  { id: "apagar", q: "Como apago uma foto?", a: "" },
  { id: "pagamento", q: "O pagamento é seguro?", a: "" },
];

export interface ApoioAjudaProps {
  faqs?: FaqView[]; openId?: string | null; query?: string; supportHref?: string;
  onBack?: () => void; onQuery?: (q: string) => void; onToggle?: (id: string) => void;
}

export function ApoioAjuda({ faqs = FAQ_REF, openId = "app", query = "", supportHref, onBack, onQuery, onToggle }: ApoioAjudaProps = {}) {
  return (
    <CascaSite titulo="Ajuda" frase="Respostas para quem organiza e para quem fotografa." pose="oi" onBack={onBack}>
        <label className="rv-field">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input value={query} onChange={(e) => onQuery?.(e.target.value)} placeholder="Buscar uma dúvida" aria-label="Buscar" />
        </label>
        <div className="faqs">
          {faqs.map((f) => (
            <div key={f.id} className={`faq${f.id === openId ? " open" : ""}`} data-testid={`faq-${f.id}`}>
              <div className="row between" role="button" tabIndex={0} aria-expanded={f.id === openId} style={{ cursor: "pointer" }} onClick={() => onToggle?.(f.id)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggle?.(f.id); } }}>
                <b>
                  {f.q}
                </b>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </div>
              {/* a resposta fechada continua no HTML: é o que o Google lê */}
              <p hidden={f.id !== openId}>{f.a}</p>
            </div>
          ))}
        </div>
        {!faqs.length && <p className="rv-body muted" role="status">Nada com essas palavras. Tente outras, ou fale com a gente.</p>}
        <a className="rv-btn rv-btn--block" href={supportHref}><Icon name="email" decorative size={20} />Falar com o suporte</a>
    </CascaSite>
  );
}
