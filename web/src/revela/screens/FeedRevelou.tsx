"use client";
/* 24c · O momento da revelação: azul com o símbolo, o laranja cobre, a foto surge. A tela que fica é laranja, com as fotos sobre ela. */
import { useEffect, useRef, useState } from "react";
import { Simbolo } from "@/components/revela/Simbolo";
import { reduced, revealMoment } from "@/lib/motion/revela-motion";
import { useMomentOnce } from "@/lib/motion/use-moments";
import { Mascote } from "../Mascote";

export interface RevelouPrint { /** foto do evento: liga a cópia da mesa à miniatura da lista */ id?: string; src: string; stampLeft: string; stampRight: string }
export const REVELOU_REF_PRINTS: RevelouPrint[] = [
  { src: "/revela/ref/sc-pista.jpg", stampLeft: "'27 03 14", stampRight: "você" },
  { src: "/revela/ref/sc-bolo.jpg", stampLeft: "'27 03 14", stampRight: "Rafa" },
  { src: "/revela/ref/sc-aliancas.jpg", stampLeft: "'27 03 14", stampRight: "Leo" },
];
/** Se o aparelho travar a animação, as fotos aparecem assim mesmo. */
const LIMITE_MS = 2600;

export interface FeedRevelouProps {
  /** "Dom, 15 mar · 12:00" */
  stamp?: string;
  text?: string;
  /** a primeira é a que surge no meio da mesa */
  prints?: RevelouPrint[];
  /** a festa não teve nenhuma foto (as que só não chegaram ainda deixam a mesa livre, sem mascote) */
  vazia?: boolean;
  /** a animação acabou: a fase do evento pode trocar de cor */
  onTurn?: () => void;
  onOpen?: () => void;
  /** "Pular", com a capa ainda por cima (padrão: o mesmo que `onOpen`) */
  onSkip?: () => void;
}

/** Cada foto surge por opacidade quando a mesa abre e a imagem já chegou, o que vier por último. */
function Foto({ foto, ordem, aberta }: { foto: RevelouPrint; ordem: number; aberta: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const [pronta, setPronta] = useState(false);
  const visivel = aberta && pronta;
  useMomentOnce(visivel, () => {
    if (!reduced()) el.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 700 - ordem * 120, delay: ordem * 120, easing: "ease-out", fill: "backwards" });
  });
  return (
    <div ref={el} className="rv-print" data-revelou={foto.id} style={visivel ? undefined : { opacity: 0 }}>
      <img src={foto.src} alt="Foto de convidado" onLoad={() => setPronta(true)} onError={() => setPronta(true)} ref={(i) => { if (i?.complete && !pronta) setPronta(true); }} />
      <div className="rv-print__cap">
        <span>{foto.stampLeft}</span>
        <span>{foto.stampRight}</span>
      </div>
    </div>
  );
}

export function FeedRevelou({ stamp = "Dom, 15 mar · 12:00", text = "As 418 fotos de Ana & Leo estão prontas. 27 são suas.", prints = REVELOU_REF_PRINTS, vazia = false, onTurn, onOpen, onSkip = onOpen }: FeedRevelouProps = {}) {
  const capa = useRef<HTMLDivElement>(null);
  const cor = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef(onTurn);
  useEffect(() => { turn.current = onTurn; });
  const [aberta, setAberta] = useState(false);
  const [livre, setLivre] = useState(false); // a capa saiu: o toque chega na tela, e "Pular" não fica invisível por cima
  const [acabou, setAcabou] = useState(false);
  const montada = useRef(false);
  useEffect(() => {
    montada.current = true;
    return () => { montada.current = false; };
  }, []);
  useMomentOnce(true, () => {
    if (!capa.current || !cor.current || !title.current || !canvas.current) return;
    const cena = revealMoment({ capa: capa.current, cor: cor.current, title: title.current, canvas: canvas.current, aoAbrir: () => setAberta(true), aoLiberar: () => setLivre(true) });
    void Promise.race([cena, new Promise((ok) => setTimeout(ok, LIMITE_MS))]).then(() => {
      if (!montada.current) return; // "Pular" já fechou a tela
      setAberta(true);
      setLivre(true);
      setAcabou(true);
      turn.current?.();
    });
  });
  return (
    <div className="scr revelou">
      <p role="status" className="rv-sr-only">{acabou ? "As fotos foram reveladas" : ""}</p>
      <canvas ref={canvas} className="rvm-fx" aria-hidden="true" data-testid="confete" />
      <div className="safe" inert={!livre}>
        <p className="revelou__hora">{stamp}</p>
        <h1 ref={title} className="rv-display">Revelou.</h1>
        <p className="revelou__texto">{text}</p>
        <div className="table revelou__mesa">
          {vazia ? <Mascote nome="festa" largura={330} /> : prints.slice(0, 3).map((p, i) => <Foto key={p.src} foto={p} ordem={i} aberta={aberta} />)}
        </div>
        <button type="button" className="rv-btn rv-btn--block" onClick={onOpen}>
          Ver as fotos
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
      {!livre && (
        <div ref={capa} className="revelou__capa" data-testid="revelacao-capa">
          <div ref={cor} className="revelou__cor" />
          <Simbolo tamanho={132} cor="tinta" />
          <button type="button" className="rv-btn revelou__pular" onClick={onSkip}>Pular</button>
        </div>
      )}
      <div className="home-ind" />
    </div>
  );
}
