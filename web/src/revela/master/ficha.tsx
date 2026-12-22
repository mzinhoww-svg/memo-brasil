"use client";
/* Da tabela do Master à ficha: o nome tocado vira o título, e "Voltar" devolve a lista com o filtro e a posição em que estava. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { LinhaTitulo } from "../linha-titulo";
import { MasterStatePage, type MasterStatePageProps } from "./MasterState";

interface Saida { lista: string; destino: string; titulo: string; y: number; voltando: boolean }
let saida: Saida | undefined;

const caminho = (url: string) => url.split(/[?#]/)[0];
const nomeDe = (href: string) => `ficha-${caminho(href).split("/").pop()}`;
const outraAba = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;

/** Endereço da tela anterior desta aba, onde o navegador conta (Navigation API). */
function telaAnterior(): string | undefined {
  type Entrada = { index: number; url: string | null };
  const nav = (window as unknown as { navigation?: { currentEntry: Entrada | null; entries(): Entrada[] } }).navigation;
  const url = nav?.currentEntry ? nav.entries()[nav.currentEntry.index - 1]?.url : undefined;
  if (!url) return undefined;
  const u = new URL(url);
  return u.origin === window.location.origin ? u.pathname + u.search : undefined;
}

export interface LinkFichaProps { href: string; titulo: string; children?: ReactNode; className?: string; "aria-label"?: string }

/** Link de uma linha para a ficha. Sem `children`, mostra o título, e é ele que anda até o alto da ficha. */
export function LinkFicha({ href, titulo, children, ...resto }: LinkFichaProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const principal = children === undefined;
  useEffect(() => {
    if (!principal || !saida?.voltando || saida.destino !== href) return;
    const { y } = saida;
    saida = undefined;
    window.scrollTo(0, y);
    ref.current?.focus({ preventScroll: true });
  }, [href, principal]);
  return (
    <Link ref={ref} href={href} {...resto} onClick={(e) => {
      if (!outraAba(e)) saida = { lista: window.location.pathname + window.location.search, destino: href, titulo, y: window.scrollY, voltando: false };
    }}>
      {children ?? <LinhaTitulo nome={nomeDe(href)}><span className="mnome">{titulo}</span></LinhaTitulo>}
    </Link>
  );
}

/** O nome no alto da ficha: o mesmo da linha tocada. */
export function TituloFicha({ id, children }: { id: string; children: ReactNode }) {
  return <LinhaTitulo nome={nomeDe(id)}><span className="mnome">{children}</span></LinhaTitulo>;
}

/** Enquanto a ficha carrega: já com o nome tocado no lugar do título. Aberta por link direto, mostra o nome da área. */
export function FichaCarregando({ area, ...state }: Omit<MasterStatePageProps, "variant">) {
  const [de] = useState(() => (saida && !saida.voltando ? saida : undefined));
  return <MasterStatePage {...state} variant="loading" area={de ? <TituloFicha id={de.destino}>{de.titulo}</TituloFicha> : area} />;
}

/** "Voltar" para a lista `href`, com o filtro e a posição de antes quando a pessoa veio dela. */
export function VoltarLista({ href, className = "rv-btn rv-btn--sm", children }: { href: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <Link className={className} href={href} onClick={(e) => {
      if (outraAba(e)) return;
      const daqui = saida && caminho(saida.lista) === href && saida.destino === window.location.pathname ? saida : undefined;
      if (daqui) daqui.voltando = true;
      const anterior = telaAnterior();
      if (anterior && caminho(anterior) === href) { e.preventDefault(); router.back(); return; } // a lista ainda está na memória do navegador
      if (daqui) { e.preventDefault(); router.push(daqui.lista, { scroll: false }); }
    }}>{children}</Link>
  );
}
