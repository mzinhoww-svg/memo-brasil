"use client";
/* Casca dos passos de criar o evento: tela inteira, com o progresso no alto, o corpo que rola e a ação sempre à vista. */
import { useEffect, useState, type ReactNode } from "react";
import { useWizardDirection } from "./wizard-motion";

const BACK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

export function WizardSheet({ step, title, caption, children, next = "Próximo", onBack, onNext, busy, foot, bar, stretch = false }: {
  step: number; title: string; caption: string; children: ReactNode; next?: string; onBack?: () => void; onNext?: () => void; busy?: boolean;
  /** Texto fixo logo acima da barra de ação (ex.: aviso de aceite); não rola com o corpo e não cobre o botão. */
  foot?: ReactNode;
  /** Troca a barra de ação (ex.: o teclado do desenho de referência). */
  bar?: ReactNode;
  /** Corpo na largura toda e a partir do alto (campos de texto), em vez de centralizado. */
  stretch?: boolean;
}) {
  const dir = useWizardDirection();
  // o traço do passo atual enche depois de montar (transição do kit); os anteriores já entram cheios
  const [filled, setFilled] = useState(step - 1);
  useEffect(() => {
    const id = requestAnimationFrame(() => setFilled(step));
    return () => cancelAnimationFrame(id);
  }, [step]);
  return (
    <div className="wz">
      <header className="wz__topo">
        <button type="button" className="rv-icon-btn rv-press" aria-label="Voltar" onClick={onBack} disabled={busy}>{BACK}</button>
        <div className="rv-steps">
          {Array.from({ length: 7 }, (_, i) => <i key={i} className={`rv-seg${i < step ? " on" : ""}`} data-on={i < filled} />)}
        </div>
        <span className="wz__passo" aria-label={`Passo ${step} de 7`}>{step}/7</span>
      </header>
      <div className={`wz__corpo${stretch ? " wz__corpo--campos" : ""} ${dir ? "rv-step" : "rv-rise"}`} data-dir={dir}>
        <div className="wz__titulo">
          <h1>{title}</h1>
          <p>{caption}</p>
        </div>
        {children}
      </div>
      <div className="wz__acao">
        {foot}
        {bar ?? <button type="button" className="rv-btn rv-btn--primary rv-btn--block rv-press" onClick={onNext} disabled={busy} aria-busy={busy || undefined}>{next}</button>}
      </div>
    </div>
  );
}
