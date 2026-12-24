"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, ScreenSkeleton } from "@/components/revela";
import { CameraPronta } from "@/revela/screens/CameraPronta";
import { useEventData } from "@/features/app/hooks";
import { inviteUrl } from "@/features/invitations/links";
import { invitePreview, whatsappInvite } from "@/features/invitations/message";
import { copyText } from "@/features/invitations/share";
import { HostWhatsappOptIn } from "@/features/host-whatsapp/HostWhatsappOptIn";
import { markStep } from "@/features/billing/steps";
import { WelcomeOffer } from "@/features/billing/WelcomeOffer";
import { wrapOf } from "@/domain/options";

export default function Pronto() {
  const { id } = useParams<{ id: string }>();
  const { event, loading, error, refresh } = useEventData({ id });
  const [retrying, setRetrying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const linkInput = useRef<HTMLInputElement>(null);
  // o foco vem depois de o campo aparecer: escondido, a seleção não ajuda ninguém
  useEffect(() => { if (copyFailed) { linkInput.current?.focus(); linkInput.current?.select(); } }, [copyFailed]);
  const link = event ? inviteUrl(window.location.origin, event.code) : "";

  if (loading) return <main className="app-col"><ScreenSkeleton label="Preparando o convite…" /></main>;
  if (!event && error) return (
    <main className="app-col app-fluid"><div className="app-screen">
      <h1 className="titulo-tela app-h1">Não deu para abrir o convite agora.</h1>
      <p className="app-p" role="alert">{error === "forbidden" ? "Esta conta não tem acesso ao evento. Entre com a conta Google que o criou." : "Não conseguimos carregar o evento. Confira sua conexão e tente novamente."}</p>
      <Button disabled={retrying} aria-busy={retrying} onClick={async () => { setRetrying(true); try { await refresh(); } catch { /* o aviso continua disponível para repetir */ } finally { setRetrying(false); } }} block>{retrying ? "Tentando novamente…" : "Tentar novamente"}</Button>
      <Button href="/eventos" variant="secundario" block>Meus eventos</Button>
    </div></main>
  );
  if (!event) return <main className="app-col app-fluid"><div className="app-screen"><h1 className="titulo-tela app-h1">Não achamos esse evento.</h1><Button href="/" block>Voltar ao início</Button></div></main>;

  /** Copia de verdade ou avisa: nunca diz "copiado" sem ter copiado (UX-12). */
  async function copy() {
    if (await copyText(link)) {
      setCopied(true); setCopyFailed(false);
      markStep(event!.id, "convite_enviado");
      return;
    }
    setCopied(false); setCopyFailed(true);
  }

  return (
    <>
      <CameraPronta name={event.title} cam={`/revela/turma/landing-${wrapOf(event.cameraStyle)}.webp`} printHref={`/painel/${event.id}/qr`} panelHref={`/painel/${event.id}`}
        preview={invitePreview(event, link)} whatsappHref={whatsappInvite(event, link)} onWhatsapp={() => markStep(event.id, "convite_enviado")}
        copied={copied} onCopy={() => void copy()}
        aviso={
          <div className={copyFailed ? "pronta__link" : "rv-sr-only"}>
            {copyFailed && <span role="alert">Não conseguimos copiar. O link está selecionado.</span>}
            <input ref={linkInput} data-testid="link-convite" aria-label="Link do convite" readOnly value={link} />
          </div>
        }
        offer={<WelcomeOffer eventId={event.id} mode="claim" />} extra={<HostWhatsappOptIn variant="criacao" event={event} />} />
      {/* leitura por teste/automação; fora da vista */}
      <span className="rv-sr-only" data-testid="codigo">{event.code}</span>
    </>
  );
}
