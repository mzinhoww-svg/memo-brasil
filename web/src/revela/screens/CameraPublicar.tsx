"use client";
/* Camera-publicar.html (passo 8): mesmo markup e classes da referência; planos do catálogo por props (padrão = desenho). */
import Link from "next/link";
import { useState } from "react";
import { Cam3D } from "@/components/revela/Cam3D";
import { Button, Field } from "@/components/revela";
import { PackSwitch, type PackSwitchProps } from "../PackSwitch";
import { PlanCards } from "../PlanCards";
import { WizardSheet } from "../WizardSheet";

export interface PlanView { code: string; tier: string; price: string; /** Preço cheio, riscado, quando há oferta. */ was?: string; lines: [string, string] }
export const PLANS_REF: PlanView[] = [
  { code: "gratis", tier: "Grátis", price: "Grátis", lines: ["10 convidados", "10 poses cada"] },
  { code: "festa", tier: "Festa", price: "R$ 29", lines: ["30 convidados", "24 poses cada"] },
  { code: "celebracao", tier: "Celebração", price: "R$ 89", lines: ["100 convidados", "24 poses cada"] },
  { code: "casamento", tier: "Casamento", price: "R$ 189", lines: ["250 convidados", "36 poses cada"] },
  { code: "grande", tier: "Grande", price: "R$ 349", lines: ["500 convidados", "poses livres"] },
];

export interface CameraPublicarProps {
  image?: string; wrapLabel?: string; posesLabel?: string; revealLabel?: string;
  plans?: PlanView[]; selected?: string; payNote?: string; next?: string; busy?: boolean; error?: string;
  /** Interruptor "Mais poses" sob os cartões (só nos planos que têm pacote). */
  pack?: PackSwitchProps;
  /** Aviso de aceite junto ao botão: tocar em continuar vale como aceite dos Termos e da Política. */
  legal?: { termsHref: string; privacyHref: string };
  /** Código de cortesia guardado neste aparelho: avisa que ele será aplicado ao criar o evento. */
  codeNotice?: string;
  /** Campo "Tenho um cupom" no fim do passo: devolve o texto do erro, ou nada quando o cupom entrou. Sem isto, o campo não aparece. */
  onCoupon?: (code: string) => Promise<string | undefined>;
  onSelect?: (code: string) => void; onBack?: () => void; onNext?: () => void;
}

function Cupom({ onApply }: { onApply: (code: string) => Promise<string | undefined> }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  if (!open) return <Button variant="texto" onClick={() => setOpen(true)}>Tenho um cupom</Button>;
  async function apply(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !value.trim()) return;
    setBusy(true);
    setError(undefined);
    try { setError(await onApply(value)); } finally { setBusy(false); }
  }
  return (
    <form className="plano-codigo-linha" onSubmit={apply} data-testid="cupom">
      <Field label="Cupom" value={value} onChange={(e) => setValue(e.target.value.toUpperCase())} error={error} autoCapitalize="characters" autoComplete="off" spellCheck={false} code />
      <Button type="submit" disabled={busy || !value.trim()}>{busy ? "Conferindo…" : "Aplicar"}</Button>
    </form>
  );
}

export function CameraPublicar({
  image = "/revela/turma/landing-casamento.webp", wrapLabel = "Casamento", posesLabel = "27 por pessoa", revealLabel = "dom, 12:00",
  plans = PLANS_REF, selected = "casamento", payNote = "Pix, sem sair do app", next = "Continuar · R$ 189", busy, error, pack, legal, codeNotice, onCoupon, onSelect, onBack, onNext,
}: CameraPublicarProps = {}) {
  return (
    <WizardSheet step={7} title={plans.length ? "Escolha o plano" : "Tudo pronto"}
      caption={plans.length ? "Pague uma vez por evento. Sem assinatura." : "Grátis até 10 convidados. Para mais gente, escolha o tamanho no painel."} onBack={onBack} onNext={onNext} next={next} busy={busy}
      foot={(legal || codeNotice) && (
      <>
      {codeNotice && <p className="rv-caption center" role="status" data-testid="aviso-codigo" style={{ margin: "0 0 6px", color: "var(--acao)" }}>{codeNotice}</p>}
      {legal && <p className="rv-caption center" data-testid="aviso-aceite" style={{ margin: "0" }}>
        {"Ao continuar, você aceita os "}
        <Link href={legal.termsHref} className="link" target="_blank">Termos de Uso</Link>
        {" e a "}
        <Link href={legal.privacyHref} className="link" target="_blank">Política de Privacidade</Link>
        .
      </p>}
      </>
    )}>
      <div className="wz-palco" data-fase="guardada">
        <Cam3D src={image} alt="Câmera do evento" width={plans.length ? 170 : 240} />
      </div>
      <div className="summary">
        <div><span className="rv-caption">Câmera</span><b>{wrapLabel}</b></div>
        <div><span className="rv-caption">Poses</span><b>{posesLabel}</b></div>
        <div><span className="rv-caption">Revela</span><b>{revealLabel}</b></div>
      </div>
      {plans.length > 0 && <PlanCards plans={plans} selected={selected} onSelect={onSelect} />}
      {pack && <PackSwitch {...pack} />}
      {onCoupon && <Cupom onApply={onCoupon} />}
      {error && <p className="rv-caption center" role="alert" style={{ color: "var(--danger)" }}>{error}</p>}
      {plans.length > 0 && <div className="paynote">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2.5l3.6 3.6-3.6 3.6-3.6-3.6zM12 14.3l3.6 3.6-3.6 3.6-3.6-3.6zM2.5 12l3.6-3.6 3.6 3.6-3.6 3.6zM14.3 12l3.6-3.6 3.6 3.6-3.6 3.6z" />
        </svg>
        <span>{payNote}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <span>ValidaPay</span>
      </div>}
    </WizardSheet>
  );
}
