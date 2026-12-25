"use client";
/* Apoio-precos: casca do site; dados reais por props (padrão = desenho). */
import { CascaSite } from "@/components/revela/CascaSite";
import { Icon } from "@/components/revela/Icon";
import { WhatsappLogo } from "@/components/revela/WhatsappLogo";

export interface PrecoView { code: string; name: string; line: string; price: string; on?: boolean; gratis?: boolean }
export const PRECOS_REF: PrecoView[] = [
  { code: "gratis", name: "Até 10 convidados", line: "10 poses por convidado, sem cartão", price: "Grátis", gratis: true },
  { code: "ate50", name: "Até 50 convidados", line: "36 poses por convidado", price: "R$ 9,90" },
  { code: "ate150", name: "Até 150 convidados", line: "36 poses por convidado", price: "R$ 29,90", on: true },
  { code: "ate300", name: "Até 300 convidados", line: "36 poses por convidado", price: "R$ 53,90" },
];

/** O que não depende do tamanho da festa. */
const INCLUI = ["Câmera com embalagem e o nome do evento", "QR Code pronto para imprimir", "Revelação na hora que você marcar", "Download de todas as fotos"];

export interface ApoioPrecosProps { plans?: PrecoView[]; /** Catálogo ainda chegando: esqueleto no lugar dos planos, para a página não parecer vazia. */ loading?: boolean; payNote?: string; payProvider?: string; salesHref?: string; onBack?: () => void; onNext?: () => void }

export function ApoioPrecos({ plans = PRECOS_REF, loading = false, payNote = "Pix, sem sair do app", payProvider = "ValidaPay", salesHref, onBack, onNext }: ApoioPrecosProps = {}) {
  return (
    <CascaSite titulo="Quantos convidados vão à festa?" frase="Pagamento único por evento, sem assinatura. Convidados não pagam nada e não precisam baixar app." pose="aponta" onBack={onBack}>
      <div className="preco-linhas" aria-busy={loading || undefined}>
        {loading && <span className="rv-sr-only" role="status">Carregando os preços…</span>}
        {loading && [0, 1, 2].map((i) => <span key={i} className="rv-skeleton" data-testid="esqueleto-preco" aria-hidden="true" />)}
        {!loading && plans.map((p) => (
          <div key={p.code} className={`pplan${p.on ? " on" : ""}`} data-testid={`preco-${p.code}`}>
            <div>
              <b>{p.name}</b>
              <span>{p.line}</span>
            </div>
            <strong data-gratis={p.gratis || undefined}>{p.price}</strong>
          </div>
        ))}
      </div>
      <button className="rv-btn rv-btn--block rv-btn--primary" onClick={onNext}>
        Criar evento grátis
        <Icon name="seguir" decorative size={18} />
      </button>
      <ul className="preco-inclui" aria-label="Em todos os planos">
        {INCLUI.map((t) => <li key={t}><Icon name="check" decorative size={20} />{t}</li>)}
      </ul>
      <div className="paynote">
        <Icon name="cadeado" decorative size={18} />
        <span>{payNote}</span>
        <span aria-hidden="true">·</span>
        <span>{payProvider}</span>
      </div>
      {salesHref && <a className="rv-btn rv-btn--block rv-btn--whatsapp" href={salesHref} target="_blank" rel="noopener noreferrer"><WhatsappLogo />Mais de 300 convidados? Fale no WhatsApp</a>}
    </CascaSite>
  );
}
