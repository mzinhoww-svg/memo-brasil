"use client";
/*
 * Painel inicial do anfitrião (P1 da auditoria): o painel do anfitrião organizado pelas fases da festa.
 * - Bloco principal na cor da fase (`data-fase`), sempre com ícone e palavra: número que muda com a fase e, embaixo, a linha da festa.
 * - Linha da festa: Preparar · Festa · Filme · Revelado, com a fase atual marcada (aria-current="step").
 * - Próximo passo: UMA ação, escolhida pelos dados do evento, e o único botão cheio da tela.
 * - Atalhos agrupados por fase, com o grupo da fase atual primeiro. Mesmos destinos do painel atual.
 * Só tokens (sem hex). Estilos em styles/painel-fases.css.
 */
import Link from "next/link";
import "@/styles/painel-fases.css";
import { NextStep } from "@/components/revela/NextStep";
import { FaseIcone } from "@/components/revela/FaseTag";
import type { IconName } from "@/components/revela/Icon";
import { PhaseRail } from "@/components/revela/PhaseRail";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import type { Fase } from "@/domain/reveal";
import type { BlocoPrincipal, EtapaPainel } from "@/features/admin/bloco-principal";
import { rolarDigitos } from "@/lib/motion/rolar-digitos";
import { chegarNaLista, LinhaTitulo, nomeDaRota, sairDaLista } from "../linha-titulo";
import { ScreenHeader, svgProps } from "../painel-ui";

export interface PainelFasesProps {
  name: string;
  fase: EtapaPainel;
  /** Carimbo curto de cada fase, na ordem da linha (ex.: "Sáb, 14", "16:30", "Dom, 12:00"). */
  marcos: [string, string, string, string];
  /** Evento sem revelação marcada (fotos aparecem na hora): a 3ª e a 4ª fase viram "Depois". */
  semRevelacao?: boolean;
  /** Cor do bloco principal. Sem ela, decide pela fase: só é "guardada" quem ainda vai revelar. */
  cor?: Fase;
  hero: BlocoPrincipal;
  facts: { guests: string; guestsOf: string; reports: number };
  proximo: { titulo: string; texto: string; acao: string; href: string; icone?: IconName; tom?: "alerta" };
  links: Record<Atalho, { sub: string; href: string }>;
  settingsHref: string;
  /** PROPOSTA: últimas fotos. Sem `src`, o quadro fica guardado (azul com cadeado): o anfitrião só vê antes da hora se quiser. */
  recentes?: { id: string; src?: string }[];
  onBack?: () => void;
  extra?: ReactNode;
}

export type Atalho = "convites" | "programacao" | "aparencia" | "convidados" | "avisos" | "moderacao" | "conteudo" | "downloads" | "plano";

const ICON: Record<Atalho, ReactNode> = {
  convites: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  programacao: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  aparencia: <><circle cx="12" cy="12" r="9" /><path d="M12 21a2 2 0 0 1 0-4h2a3 3 0 0 0 3-3" /></>,
  convidados: <><circle cx="9" cy="8" r="3.5" /><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.6c2.4.6 4 2.4 4 5.4" /></>,
  avisos: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10 21a2 2 0 0 0 4 0" /></>,
  moderacao: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  conteudo: <><rect x="3" y="3" width="8" height="8" rx="1" /><rect x="13" y="3" width="8" height="8" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" /><rect x="13" y="13" width="8" height="8" rx="1" /></>,
  downloads: <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />,
  plano: <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />,
};
const LABEL: Record<Atalho, string> = {
  convites: "Convites e QR", programacao: "Programação", aparencia: "Aparência", convidados: "Convidados", avisos: "Avisos",
  moderacao: "Moderação", conteudo: "Fotos guardadas", downloads: "Downloads", plano: "Plano",
};
const GRUPOS: { fase: EtapaPainel; titulo: string; itens: Atalho[] }[] = [
  { fase: "preparar", titulo: "Antes da festa", itens: ["convites", "programacao", "aparencia"] },
  { fase: "festa", titulo: "Durante a festa", itens: ["convidados", "avisos", "moderacao"] },
  { fase: "laboratorio", titulo: "Depois da festa", itens: ["conteudo", "downloads"] },
];
const ORDEM: EtapaPainel[] = ["preparar", "festa", "laboratorio", "revelado"];

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const baseDe = (href: string) => href.replace(/\/[^/]*$/, "");

/** Chegou foto: os dígitos rolam do número antigo até o novo. */
function Numero({ n }: { n: string }) {
  const el = useRef<HTMLElement>(null), antes = useRef(n);
  useIsoLayoutEffect(() => {
    const de = antes.current;
    antes.current = n;
    if (el.current) return rolarDigitos(el.current, de, n);
  }, [n]);
  return <b ref={el} className="pr-hero-n">{n}</b>;
}

/** Atalho de uma área: o nome tocado vira o título dela. */
function Linha({ href, icone, nome, sub }: { href: string; icone: ReactNode; nome: string; sub: string }) {
  return (
    <Link href={href} className="pcard" onClick={() => sairDaLista(baseDe(href), href)}>
      <svg {...svgProps} aria-hidden="true">{icone}</svg>
      <LinhaTitulo nome={nomeDaRota(href)}><b>{nome}</b></LinhaTitulo>
      <span className="pcard-sub">{sub}</span>
      <i className="pcard-go" aria-hidden="true" />
    </Link>
  );
}

export function PainelFases({ name, fase, marcos, semRevelacao, cor = semRevelacao || fase === "revelado" ? "revelada" : "guardada", hero, facts, proximo, links, settingsHref, recentes = [], onBack, extra }: PainelFasesProps) {
  const at = semRevelacao && fase === "revelado" ? 2 : ORDEM.indexOf(fase);
  const nomes = semRevelacao ? ["Preparar", "Festa", "Depois", ""] : ["Preparar", "Festa", "Filme", "Revelado"];
  const fases = ORDEM.slice(0, semRevelacao ? 3 : 4);
  // o grupo da fase atual sobe; filme e revelado usam o mesmo grupo ("Depois da festa")
  const atual = fase === "revelado" ? "laboratorio" : fase;
  const grupos = [...GRUPOS.filter((g) => g.fase === atual), ...GRUPOS.filter((g) => g.fase !== atual)];
  const lista = useRef<HTMLDivElement>(null), base = baseDe(settingsHref);
  // antes da pintura: a volta mede as linhas já no lugar, e o nome desce até a que foi tocada
  useIsoLayoutEffect(() => {
    const volta = chegarNaLista(base);
    if (!volta) return;
    window.scrollTo(0, volta.y);
    // no computador a lista some e o mesmo atalho está no menu lateral
    const href = `[href="${CSS.escape(volta.destino)}"]`, linha = lista.current?.querySelector<HTMLElement>(`.pcard${href}`);
    linha?.focus({ preventScroll: true });
    if (!linha || document.activeElement !== linha) document.querySelector<HTMLElement>(`.pf-lado__item${href}`)?.focus({ preventScroll: true });
  }, [base]);
  return (
    <div className="scr dz" ref={lista}>
      <div className="safe">
        <ScreenHeader onBack={onBack} title={name} action={(
          <Link href={settingsHref} className="rv-icon-btn" aria-label="Ajustes do evento">
            <svg {...svgProps} aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
          </Link>
        )} />

        <div className="dz-cols">
        <div className="dz-main">
        <section className="pr-hero" data-fase={cor} aria-label={hero.k}>
          <span className="pr-hero-k"><FaseIcone fase={cor} />{hero.k}</span>
          <Numero n={hero.n} />
          <small>{hero.note}<span className="dz-so-largo">{`, ${facts.guests} ${facts.guestsOf} convidados`}</span></small>
          <PhaseRail fases={nomes.slice(0, fases.length)} marcos={marcos} atual={at} />
        </section>

        <div className="dz-passo"><NextStep {...proximo} /></div>

        {recentes.length > 0 && (
          <section className="pr-tira" aria-labelledby="pr-tira-h">
            <div className="pr-tira__h"><h2 id="pr-tira-h" className="rv-group-h">{cor === "guardada" ? "No filme" : "Últimas fotos"}</h2><Link href={links.conteudo.href}>Ver todas</Link></div>
            <Link href={links.conteudo.href} className="pr-tira__filme" aria-hidden="true" tabIndex={-1}>
              {recentes.map((r) => <span key={r.id} data-fase={cor}>{r.src
                // eslint-disable-next-line @next/next/no-img-element -- blob local ou URL assinada
                ? <img src={r.src} alt="" /> : cor === "guardada" && <FaseIcone fase="guardada" />}</span>)}
            </Link>
          </section>
        )}

        {extra && <div className="stack dz-extra">{extra}</div>}

        </div>
        <div className="dz-side">
        {grupos.map((g, gi) => (
          <section key={g.fase} aria-labelledby={`dz-g-${g.fase}`}>
            <h2 id={`dz-g-${g.fase}`} className="rv-group-h dz-group-h">
              {g.titulo}{gi === 0 && <span className="dz-agora">agora</span>}
            </h2>
            <div className="pgrid">
              {g.itens.map((k) => (
                <Linha key={k} href={links[k].href} icone={ICON[k]} nome={k === "conteudo" && cor === "revelada" ? "Fotos" : LABEL[k]} sub={links[k].sub} />
              ))}
            </div>
          </section>
        ))}
        <h2 className="rv-group-h dz-group-h">Conta do evento</h2>
        <div className="pgrid">
          <Linha href={links.plano.href} icone={ICON.plano} nome={LABEL.plano} sub={links.plano.sub} />
        </div>
        </div>
        </div>
      </div>
    </div>
  );
}

/** Dados de exemplo para a amostra (/dev/direcao): o mesmo evento nas quatro fases. */
export function painelFasesExemplo(fase: EtapaPainel): PainelFasesProps {
  const base = "#";
  const links = Object.fromEntries((["convites", "programacao", "aparencia", "convidados", "avisos", "moderacao", "conteudo", "downloads", "plano"] as Atalho[])
    .map((k) => [k, { sub: "", href: base }])) as PainelFasesProps["links"];
  links.convites.sub = "12 links"; links.programacao.sub = "6 momentos"; links.aparencia.sub = "Casamento"; links.plano.sub = "Casamento";
  links.convidados.sub = fase === "preparar" ? "ninguém ainda" : "32 entraram"; links.avisos.sub = fase === "festa" ? "1 agendado" : "nenhum";
  links.moderacao.sub = fase === "festa" ? "2 denúncias" : "nada a revisar"; links.conteudo.sub = fase === "preparar" ? "nenhuma" : "418 fotos";
  links.downloads.sub = fase === "revelado" ? "ZIP pronto" : "depois da revelação";
  const marcos: PainelFasesProps["marcos"] = ["hoje", "sáb, 16:30", "dom, 02:00", "dom, 12:00"];
  const comum = { name: "Ana & Leo", marcos, links, settingsHref: base, onBack: () => undefined };
  if (fase === "preparar") return { ...comum, fase,
    hero: { k: "Ficam guardadas até a revelação", n: "3", note: "dias para a festa · sáb, 14 mar, 16:30" },
    facts: { guests: "0", guestsOf: "de 250", reports: 0 },
    proximo: { titulo: "Espalhe o convite", texto: "Ninguém entrou ainda. Imprima o QR para as mesas ou mande o link no grupo da família.", acao: "Ver convites e QR", href: base, icone: "qr" } };
  if (fase === "festa") return { ...comum, fase,
    hero: { k: "Fotos guardadas", n: "418", note: "38 na última hora" },
    facts: { guests: "32", guestsOf: "de 250", reports: 2 },
    proximo: { titulo: "Revise 2 denúncias", texto: "Uma foto e um comentário foram denunciados. Só você vê a denúncia; quem tirou não sabe quem denunciou.", acao: "Abrir moderação", href: base, tom: "alerta" } };
  if (fase === "laboratorio") return { ...comum, fase,
    hero: { k: "Fotos guardadas", n: "418", note: "Revelam domingo, 12:00" },
    facts: { guests: "32", guestsOf: "de 250", reports: 0 },
    proximo: { titulo: "Revise antes de revelar", texto: "O filme fechou. Até domingo, 12:00, só você vê as fotos: esconda o que não deve aparecer no álbum.", acao: "Ver as 418 fotos", href: base, icone: "olho" } };
  return { ...comum, fase,
    hero: { k: "Fotos reveladas", n: "418", note: "de 32 convidados · domingo, 12:00" },
    facts: { guests: "32", guestsOf: "de 250", reports: 0 },
    proximo: { titulo: "Baixe o álbum", texto: "Todas as fotos em alta, num ZIP. Ficam guardadas por 90 dias depois do fim da festa.", acao: "Baixar todas as fotos", href: base, icone: "baixar" } };
}
