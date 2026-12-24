"use client";

import { useCallback, useEffect, useState } from "react";
import { WhatsappLogo } from "@/components/revela/WhatsappLogo";
import { addDays, daysBetween, longDay } from "@/features/events/wizard-time";
import { epochToZoned, zonedToEpoch } from "@/domain/reveal";
import { getHostWhatsappStatus, HostWhatsappError, requestHostWhatsappLink, subscribeHostWhatsapp, type HostWhatsappStatus } from "./api";

type Quando = { startAt: number; timezone: string };

const ERRORS = {
  gateway: "O WhatsApp não respondeu agora. Tente de novo em instantes.",
  muitas: "Você pediu várias vezes seguidas. Espere alguns minutos e tente de novo.",
  rede: "Sem conexão agora. Confira a internet e toque de novo.",
} as const;

/**
 * Opt-in do anfitrião: lembretes do evento e do pagamento no WhatsApp. Consentimento explícito (a pessoa toca e envia a mensagem
 * pelo próprio WhatsApp); some quando o recurso está desligado ou fora da nuvem; "SAIR" desativa a qualquer momento.
 */
const COPY = {
  painel: {
    title: "Avisos no WhatsApp",
    body: "Receba os lembretes do seu evento e do pagamento no seu WhatsApp. Só sobre os seus eventos; para sair, envie SAIR a qualquer momento.",
    cta: "Receber avisos no WhatsApp",
  },
  // logo depois de criar o evento: pergunta clara e opcional (texto da Coordenação)
  criacao: {
    title: "Quer receber no WhatsApp os lembretes do seu evento?",
    body: "Avisamos quando faltar pouco para a festa e quando os convidados chegarem ao limite. Responda SAIR quando quiser.",
    cta: "Sim, quero receber no WhatsApp",
  },
} as const;

/** Título da pergunta na criação: com dois dias ou mais, diz o dia da véspera (o lembrete das 10 h). `null` = festa hoje, não há o que lembrar. */
export function tituloDaCriacao(event: Quando, now: number): string | null {
  const dias = daysBetween(now, event.startAt, event.timezone);
  if (dias <= 0) return null;
  if (dias === 1) return COPY.criacao.title;
  return `Quer um lembrete na véspera, ${longDay(zonedToEpoch(addDays(epochToZoned(event.startAt, event.timezone).date, -1), "12:00", event.timezone), event.timezone)}?`;
}

export function HostWhatsappOptIn({ variant = "painel", event }: { variant?: keyof typeof COPY; /** Só na criação: a data decide a pergunta. */ event?: Quando } = {}) {
  const copy = COPY[variant];
  const [now] = useState(() => Date.now());
  const title = variant === "criacao" && event ? tituloDaCriacao(event, now) : copy.title;
  const [dismissed, setDismissed] = useState(false);
  const [status, setStatus] = useState<HostWhatsappStatus | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => { void getHostWhatsappStatus().then(setStatus, () => setStatus(null)); }, []);
  useEffect(() => { load(); return subscribeHostWhatsapp(load); }, [load]);

  async function ask() {
    setBusy(true); setError(null);
    try { setLink(await requestHostWhatsappLink()); }
    catch (e) { setError(ERRORS[e instanceof HostWhatsappError ? e.kind : "rede"]); }
    finally { setBusy(false); }
  }

  if (!status?.enabled || dismissed || title === null) return null;
  if (status.optin) {
    return (
      <section className="app-card stack" data-testid="host-wa-ativado">
        <span className="wa-ok" role="status"><WhatsappLogo />Avisos no WhatsApp ativados</span>
        <p className="rv-caption">Para desativar, envie SAIR no WhatsApp.</p>
      </section>
    );
  }
  return (
    <section className="app-card stack" aria-labelledby="host-wa-titulo">
      <h2 id="host-wa-titulo" className="titulo-card app-h1">{title}</h2>
      <p className="app-p app-muted">{copy.body}</p>
      {error && <p className="rv-field-erro" role="alert">{error}</p>}
      {link ? (
        <a className="wa-btn wa-btn--compacto" href={link} target="_blank" rel="noopener"><WhatsappLogo />Abrir o WhatsApp e enviar</a>
      ) : (
        <button type="button" className="wa-btn wa-btn--compacto" onClick={() => void ask()} disabled={busy} aria-busy={busy || undefined}>
          <WhatsappLogo />{error ? "Tentar de novo" : busy ? "Preparando o WhatsApp…" : copy.cta}
        </button>
      )}
      {variant === "criacao" && !link && <button type="button" className="plano-link" onClick={() => setDismissed(true)}>Agora não</button>}
    </section>
  );
}
