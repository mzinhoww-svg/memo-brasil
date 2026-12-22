/* Base: design-system/revela/html/Master-login.html. Redesenhado em 17/12/2026 (marca maior, botão de entrada em largura total,
   aviso de auditoria com escudo, sombra leve; no celular o cartão sobe para o terço de cima). Classes mlogin-* em master-mongarde.css. */
import Link from "next/link";
import type { ReactNode } from "react";
import { GoogleButton } from "@/components/revela";
import { Simbolo } from "@/components/revela/Simbolo";

export interface MasterLoginProps {
  title?: string; caption?: string;
  /** Linha de baixo, fora do cartão (no app: "Voltar ao início"). */
  footer?: ReactNode;
  /** Substitui os campos do desenho (e-mail, senha e código) pela ação real de entrada; o Master entra com a conta Google do operador. */
  action?: ReactNode;
}

export function MasterLogin({ title = "Entrar no painel", caption = "Acesso restrito a contas de operador.", action, footer }: MasterLoginProps = {}) {
  return (
    <>
    <div className="dsk">
      <div className="mlogin">
        <div className="mlogin-card">
          <div className="mlogin-brand">
            <Simbolo tamanho={56} />
            <div className="mlogin-word">
            <span className="rv-marca" style={{ fontSize: "1.5rem" }}>revela</span>
            <span className="mlogin-tag">master</span>
            </div>
          </div>
          <h1 className="mlogin-title">
            {title}
          </h1>
          <p className="mlogin-caption">
            {caption}
          </p>
          <div className="mlogin-action">
          {action ?? (
            <>
          <label className="rv-field">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M3 7l9 6 9-6" />
            </svg>
            <input defaultValue="marcos@revela.app" aria-label="E-mail" />
          </label>
          <label className="rv-field" style={{ "marginTop": "10px" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <input defaultValue="••••••••••••" aria-label="Senha" />
          </label>
          <p className="rv-caption" style={{ "margin": "18px 0 8px" }}>
            Código do app autenticador
          </p>
          <div className="otp">
            <span className="">
              4
            </span>
            <span className="">
              8
            </span>
            <span className="">
              2
            </span>
            <span className="">
              1
            </span>
            <span className="on">
              {" "}
            </span>
            <span className="">
              {" "}
            </span>
          </div>
          <div style={{ "marginTop": "22px" }}>
            <button className="rv-btn rv-btn--block rv-btn--primary" style={{  }}>
              Entrar
            </button>
          </div>
            </>
          )}
          </div>
          <p className="mlogin-audit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></svg>
            Toda ação fica registrada na auditoria.
          </p>
        </div>
        {footer ? <div className="mlogin-foot">{footer}</div> : null}
      </div>
      <div className="grain" />
    </div>
    </>
  );
}

/** Como a entrada aparece de verdade (/dev/revela/Master-entrar): botão do Google e "Voltar ao início". */
export function MasterEntrar() {
  return (
    <MasterLogin caption="Acesso restrito a contas de operador da plataforma."
      action={<GoogleButton block />} footer={<Link className="mlogin-back" href="/">Voltar ao início</Link>} />
  );
}
