"use client";
/* Fim do cadastro: a saída para o painel e a oferta ficam à vista, antes dos botões. */
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { Cam3D } from "@/components/revela/Cam3D";
import { Logo } from "@/components/revela/Logo";
import { Button } from "@/components/revela/Button";
import { confetti } from "@/lib/motion/revela-motion";
import { useMomentOnce } from "@/lib/motion/use-moments";

export interface CameraProntaProps {
  name?: string; cam?: string; shareLabel?: string; printHref?: string; panelHref?: string; onShare?: () => void;
  /** Oferta de boas-vindas, entre o título e os botões. */
  offer?: ReactNode;
  /** Abaixo dos botões (ex.: pergunta opcional dos avisos no WhatsApp). */
  extra?: ReactNode;
}

export function CameraPronta({ name = "Ana & Leo", cam = "/revela/turma/landing-casamento.webp", shareLabel = "Compartilhar convite", printHref = "#", panelHref = "#", onShare, offer, extra }: CameraProntaProps = {}) {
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
      {offer}
      <div className="pronta__acoes">
        <Button block icon="enviar" onClick={onShare}>{shareLabel}</Button>
        <div className="pronta__par">
          <Button variant="secundario" href={printHref}>QR para as mesas</Button>
          <Button variant="secundario" href={panelHref}>Administrar o evento</Button>
        </div>
      </div>
      {extra}
    </div>
  );
}
