"use client";
/* Fim do cadastro: chamar os convidados é a única ação cheia; a saída para o painel fica no topo e a oferta, abaixo dos botões. */
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { Cam3D } from "@/components/revela/Cam3D";
import { Logo } from "@/components/revela/Logo";
import { Button } from "@/components/revela/Button";
import { WhatsappLogo } from "@/components/revela/WhatsappLogo";
import { confetti } from "@/lib/motion/revela-motion";
import { useMomentOnce } from "@/lib/motion/use-moments";

export interface CameraProntaProps {
  name?: string; cam?: string; printHref?: string; panelHref?: string;
  /** Link `wa.me` com o convite pronto. */
  whatsappHref?: string; onWhatsapp?: () => void;
  copied?: boolean; onCopy?: () => void;
  /** Começo do convite, para a pessoa saber o que vai mandar. */
  preview?: string;
  /** Logo abaixo dos botões do convite (ex.: o link à vista quando não deu para copiar). */
  aviso?: ReactNode;
  /** Oferta de boas-vindas, abaixo dos botões. */
  offer?: ReactNode;
  /** Abaixo dos botões (ex.: pergunta opcional dos avisos no WhatsApp). */
  extra?: ReactNode;
}

export function CameraPronta({ name = "Ana & Leo", cam = "/revela/turma/landing-casamento.webp", printHref = "#", panelHref = "#", whatsappHref = "#", onWhatsapp, copied = false, onCopy, preview = "💍 No casamento Ana & Leo, cada convidado vai ter uma câmera descartável no próprio celular.", aviso, offer, extra }: CameraProntaProps = {}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // câmera pronta: o confete estoura uma vez ao abrir a tela
  useMomentOnce(true, () => { if (canvas.current) void confetti(canvas.current, { mode: "burst", origin: { x: 0.5, y: 0.25 } }); });
  return (
    <div className="pronta">
      <canvas ref={canvas} className="rvm-fx" aria-hidden="true" data-testid="confete" />
      <header className="pronta__topo">
        <Logo />
        <Link href={panelHref} className="pronta__sair rv-press">Ir para o painel</Link>
      </header>
      <section className="pronta__festa" data-fase="guardada">
        <Cam3D src={cam} alt="Câmera do evento pronta" width={190} />
        <h1>{`A câmera de ${name} está pronta`}</h1>
      </section>
      <div className="pronta__acoes">
        <p className="pronta__convite"><span className="rv-sr-only">Convite: </span>{preview}</p>
        <a className="rv-btn rv-press rv-btn--whatsapp rv-btn--bloco" href={whatsappHref} target="_blank" rel="noopener noreferrer" onClick={onWhatsapp}><WhatsappLogo /><span>Mandar no WhatsApp</span></a>
        <div className="pronta__par">
          <Button variant="secundario" onClick={onCopy}>{copied ? "Link copiado" : "Copiar link"}</Button>
          <Button variant="secundario" href={printHref}>QR para as mesas</Button>
        </div>
        {aviso}
      </div>
      {offer}
      {extra}
    </div>
  );
}
