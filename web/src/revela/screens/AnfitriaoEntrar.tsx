"use client";
/*
 * Entrada do anfitrião: WhatsApp primeiro, Google como segunda opção. Estrutura dominante: um campo só (o número) e um passo de espera.
 * O bloco da marca abre cada passo com a pergunta e a câmera; o campo e os botões vêm logo abaixo, sem nada no meio.
 * O código vai DA pessoa para o Revela (mensagem pronta no WhatsApp), então a espera é só o tempo de ela tocar em enviar.
 */
import type { FormEvent } from "react";
import { GoogleButton } from "@/components/revela/GoogleButton";
import { pelucia } from "@/components/revela/pelucia";
import { WhatsappLogo } from "@/components/revela/WhatsappLogo";
import { TopoAba } from "../TopoAba";

const CHECK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
);

export type AnfitriaoEntrarView =
  | { step: "numero"; phone: string; marketing: boolean; busy?: boolean; error?: "telefone" | "muitas" | "indisponivel" | "rede" }
  | { step: "esperando"; phone: string; waLink: string; manual?: { number: string; text: string }; showManual?: boolean; problem?: "expirado" | "outro_numero" | "rede" }
  | { step: "entrando" };

export interface AnfitriaoEntrarProps {
  view?: AnfitriaoEntrarView;
  /** Google como segunda opção (sempre presente) */
  onGoogle?: () => void;
  /** desligado: só o Google, como antes */
  whatsapp?: boolean;
  onPhone?: (raw: string) => void;
  onMarketing?: (on: boolean) => void;
  onStart?: () => void;
  onOpenWhatsapp?: () => void;
  onRetry?: () => void;
  onChangeNumber?: () => void;
  onShowManual?: () => void;
  onBack?: () => void;
}

const ERR: Record<NonNullable<Extract<AnfitriaoEntrarView, { step: "numero" }>["error"]>, string> = {
  telefone: "Confira o número: DDD e celular, só números.",
  muitas: "Muitas tentativas com este número. Espere uns minutos ou entre com o Google.",
  indisponivel: "A entrada pelo WhatsApp está fora do ar agora. Entre com o Google, logo abaixo.",
  rede: "Sem conexão agora. Confira a internet e tente de novo.",
};
const PROBLEM: Record<NonNullable<Extract<AnfitriaoEntrarView, { step: "esperando" }>["problem"]>, string> = {
  expirado: "A mensagem pronta venceu (vale 15 minutos). Gere outra e envie de novo.",
  outro_numero: "A mensagem chegou de outro WhatsApp. Envie do número que você digitou, ou troque o número.",
  rede: "Sem conexão agora. Assim que a internet voltar, continuamos daqui.",
};

const DEMO: AnfitriaoEntrarView = { step: "numero", phone: "(65) 99812-4077", marketing: false };

export function AnfitriaoEntrar({ view = DEMO, whatsapp = true, onGoogle, onPhone, onMarketing, onStart, onOpenWhatsapp, onRetry, onChangeNumber, onShowManual, onBack }: AnfitriaoEntrarProps = {}) {
  const back = (
    <button type="button" className="rv-icon-btn" aria-label="Voltar" onClick={onBack}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
    </button>
  );

  if (view.step === "entrando") {
    return (
      <div className="scr"><div className="safe" role="status" aria-live="polite">
        <div className="entrar-topo">
          <TopoAba h1 rotulo="WhatsApp confirmado" icone="check" titulo="Entrando." texto="Abrindo suas câmeras." camera={pelucia("festa")}>
            <span className="espera__filme" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</span>
          </TopoAba>
        </div>
      </div></div>
    );
  }

  if (view.step === "esperando") {
    return (
      <div className="scr">
        <div className="safe" data-testid="login-wa-esperando">
          {back}
          <div className="entrar-topo">
            <TopoAba h1 rotulo="Passo 2 de 2" titulo="Agora é só enviar." camera={pelucia("festa")}
              texto={`O WhatsApp abre com a mensagem pronta. Envie do número ${view.phone} e volte para cá: a gente entra sozinho.`} />
          </div>
          {view.problem ? (
            <p className="errline" role="alert">{PROBLEM[view.problem]}</p>
          ) : (
            <p className="rv-caption login-wa-wait" role="status" aria-live="polite">
              <span className="login-wa-dot" aria-hidden="true" />Esperando sua mensagem…
            </p>
          )}
          {view.showManual && view.manual && (
            <div className="login-wa-manual">
              <p className="rv-caption">Se o WhatsApp não abriu, mande esta mensagem para <strong>+{view.manual.number}</strong>:</p>
              <p className="login-wa-manual__text">{view.manual.text}</p>
            </div>
          )}
          <div className="grow" />
          {view.problem === "expirado" || view.problem === "outro_numero" ? (
            <button type="button" className="rv-btn rv-btn--block rv-btn--primary" onClick={onRetry}>Gerar mensagem nova</button>
          ) : (
            <a className="rv-btn rv-btn--block rv-btn--whatsapp" href={view.waLink} target="_blank" rel="noopener" onClick={onOpenWhatsapp}>
              <WhatsappLogo />Abrir o WhatsApp
            </a>
          )}
          <div className="login-wa-links">
            <button type="button" className="rv-btn rv-btn--block rv-btn--texto" onClick={onChangeNumber}>Trocar número</button>
            {!view.showManual && view.manual && <button type="button" className="rv-btn rv-btn--block rv-btn--texto" onClick={onShowManual}>O WhatsApp não abriu</button>}
          </div>
        </div>
      </div>
    );
  }

  const v = view;
  return (
    <div className="scr">
      <form className="safe" noValidate data-testid="login-wa-numero" onSubmit={(e: FormEvent) => { e.preventDefault(); if (!v.busy) onStart?.(); }}>
        {back}
        <div className="entrar-topo">
          <TopoAba h1 rotulo={whatsapp ? "Passo 1 de 2" : undefined} titulo={whatsapp ? "Qual é o seu WhatsApp?" : "Entre na sua conta."} camera={pelucia("festa")}
            texto={whatsapp ? "Você manda uma mensagem pronta e entra. Sem senha, e seu número não aparece para ninguém." : "Use a conta Google em que você criou seus eventos."} />
        </div>
        {whatsapp && (
          <>
            <div className="row" style={{ gap: "8px" }}>
              <div className="rv-field" style={{ width: "92px", justifyContent: "center" }} aria-hidden="true">+55</div>
              <label className="rv-field" style={{ flex: "1" }}>
                <input
                  aria-label="WhatsApp com DDD"
                  aria-invalid={v.error === "telefone" || undefined}
                  aria-describedby={v.error ? "login-wa-erro" : undefined}
                  inputMode="tel" autoComplete="tel-national" enterKeyHint="go" placeholder="(65) 99999-0000"
                  value={v.phone} onChange={(e) => onPhone?.(e.target.value)} autoFocus
                />
              </label>
            </div>
            {v.error && <p className="errline" id="login-wa-erro" role="alert">{ERR[v.error]}</p>}
            <label className="consent" style={{ marginTop: "20px" }}>
              <input type="checkbox" checked={v.marketing} onChange={(e) => onMarketing?.(e.target.checked)} />
              <i className={`cbx${v.marketing ? " on" : ""}`}>{CHECK}</i>
              <span className="rv-caption">Quero receber ofertas e novidades do Revela no WhatsApp. Saio quando quiser.</span>
            </label>
          </>
        )}
        <div className="entrar-vao" />
        {whatsapp && (
          <button type="submit" className="rv-btn rv-btn--block rv-btn--whatsapp" aria-disabled={v.busy || undefined} aria-busy={v.busy || undefined}>
            <WhatsappLogo />{v.busy ? "Preparando…" : "Continuar no WhatsApp"}
          </button>
        )}
        {whatsapp && <p className="login-wa-ou" aria-hidden="true">ou</p>}
        <GoogleButton block label="Entrar com o Google" onClick={onGoogle} />
        {whatsapp && <p className="rv-caption" style={{ marginTop: "12px", textAlign: "center" }}>Criou seus eventos com o Google? Entre com ele uma vez e ative os avisos no WhatsApp: depois o número já abre a mesma conta.</p>}
      </form>
    </div>
  );
}
