"use client";
/* eslint-disable @next/next/no-img-element -- mascotes em WebP estático com medidas declaradas */
/* A arquitetura previa este topo no servidor. Ele é do navegador porque o título, o fundo e a mascote mudam junto com a câmera de teste;
   o texto continua no HTML do servidor, que é o que o Google lê. */
import Link from "next/link";
import { useReducer, useRef, type ReactNode } from "react";
import { Logo } from "@/components/revela/Logo";
import { Icon } from "@/components/revela/Icon";
import { DemoFilme } from "./DemoFilme";
import { EVENTOS } from "./demo-cenas";
import { INICIO, reduzir } from "./demo-estado";

export interface TopoProps {
  /** Destino de "Tenho um convite". */
  inviteHref?: string;
  /** Aviso no alto (ex.: falha ao entrar com o Google). */
  banner?: ReactNode;
  /** Botão principal e o que fica junto dele. */
  actions: ReactNode;
  /** Convidados no plano grátis; sem ele, a nota não aparece. */
  gratisAte?: number | null;
  /** Avisos e atalhos do app abaixo dos botões. */
  extra?: ReactNode;
  /** Menu da conta (anfitrião com sessão): o convite vira ícone ao lado dele. */
  account?: ReactNode;
  /** A frase legal já vem em `actions`, ou a pessoa já aceitou ao entrar. */
  hideLegal?: boolean;
}

export function Topo({ inviteHref = "/entrar#codigo", banner, actions, gratisAte, extra, account, hideLegal = false }: TopoProps) {
  const [estado, despachar] = useReducer(reduzir, INICIO);
  const topo = useRef<HTMLElement>(null);
  const evento = EVENTOS[estado.evento], revelada = estado.fase === "revelada";

  /** A onda laranja sai do botão que revelou. */
  function revelar(botao: HTMLElement, agora: number) {
    const t = topo.current;
    if (t) {
      const a = t.getBoundingClientRect(), b = botao.getBoundingClientRect();
      t.style.setProperty("--x", `${b.left - a.left + b.width / 2}px`);
      t.style.setProperty("--y", `${b.top - a.top + b.height / 2}px`);
    }
    despachar({ tipo: "revelar", agora });
  }

  return (
    <header ref={topo} className="nv nv-topo sobre-cor" data-fase={estado.fase} data-testid="topo">
      <div className="nv-onda" aria-hidden="true" />
      <div className="nv-larg">
        <div className="nv-barra">
          <Link href="/" className="nv-marca" aria-label="Revela, início"><Logo tamanho={40} cor="tinta" /></Link>
          <nav aria-label="Principal">
            <a href="#como" className="nv-menu">Como funciona</a>
            <a href="#precos" className="nv-menu">Preços</a>
            <a href="#duvidas" className="nv-menu">Dúvidas</a>
            {/* sem prefetch: a página de entrada usa o SDK do Supabase (~60 KB) e quase todo convidado chega pelo link do QR, direto no evento */}
            {account
              ? <Link href={inviteHref} prefetch={false} className="rv-icon-btn nv-convite-icone" aria-label="Tenho um convite"><Icon name="qr" decorative size={22} /></Link>
              : <Link href={inviteHref} prefetch={false} className="rv-btn rv-btn--primary nv-convite">Tenho um convite</Link>}
            {account}
          </nav>
        </div>
        {banner}
        <div className="nv-cena">
          <div className="nv-promessa">
            {/* O h1 não muda (especificação). A frase grande troca com a demonstração, então fica fora da leitura de tela. */}
            <h1 className="rv-sr-only">A câmera dos convidados para o seu evento.</h1>
            <div className="nv-titulo" aria-hidden="true" data-testid="frase-do-topo">
              <p data-on={!revelada || undefined}>Todo mundo fotografa. Ninguém espia.</p>
              <p data-on={revelada || undefined}>Pronto. Agora todo mundo vê.</p>
            </div>
            <p className="nv-sub">A câmera descartável <span>{evento.frase}</span>, no celular de cada convidado e sem app. As fotos só aparecem na hora que você marcar, todas juntas.</p>
            <div className="nv-acoes">{actions}</div>
            {gratisAte ? <p className="nv-nota">Grátis até {gratisAte} convidados.</p> : null}
            {!hideLegal && <p className="nv-nota">Ao continuar, você aceita os <Link href="/termos">Termos</Link> e a <Link href="/privacidade">Privacidade</Link>.</p>}
            {extra && <div className="nv-avisos">{extra}</div>}
          </div>
          <div className="nv-cam">
            <div className="nv-bicho" key={`${estado.evento}-${estado.fase}`} data-oba={revelada || estado.evento > 0 || undefined}>
              <img src={`/revela/turma/landing-${revelada ? "negativo" : evento.mascote}.webp`} alt="" width={570} height={481} />
            </div>
            <DemoFilme estado={estado} despachar={despachar} aoRevelar={revelar} />
          </div>
        </div>
      </div>
      <div className="nv-furos" aria-hidden="true" />
    </header>
  );
}
