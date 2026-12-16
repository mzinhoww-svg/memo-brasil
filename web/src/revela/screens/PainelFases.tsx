"use client";
/*
 * Proposta de direção (amostra, não substitui o PainelResumo): o painel do anfitrião organizado pelas fases da festa.
 * - Linha da festa: Preparar · Festa · Laboratório · Revelado, com a fase atual marcada (aria-current="step").
 * - Próximo passo: UMA ação, escolhida pelos dados do evento (no lugar de lembrete + banner + lista competindo).
 * - Número herói muda com a fase (dias que faltam antes da festa; fotos guardadas depois). Continua o único bloco cheio.
 * - Atalhos agrupados por fase, com o grupo da fase atual primeiro. Mesmos destinos do painel atual.
 * Só tokens (sem hex). Estilos em styles/direcao.css.
 */
import Link from "next/link";
import "@/styles/direcao.css";
import type { ReactNode } from "react";
import { ScreenHeader, svgProps } from "../painel-ui";

export type Fase = "preparar" | "festa" | "laboratorio" | "revelado";

export interface PainelFasesProps {
  name: string;
  fase: Fase;
  /** Carimbo curto de cada fase, na ordem da linha (ex.: "SÁB 14", "16:30", "DOM 12:00"). */
  marcos: [string, string, string, string];
  /** Evento sem revelação marcada (fotos aparecem na hora): a 3ª e a 4ª fase viram "Depois". */
  semRevelacao?: boolean;
  hero: { k: string; n: string; note: string };
  facts: { guests: string; guestsOf: string; reports: number };
  proximo: { titulo: string; texto: string; acao: string; href: string; tom?: "alerta" };
  links: Record<Atalho, { sub: string; href: string }>;
  settingsHref: string;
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
const GRUPOS: { fase: Fase; titulo: string; itens: Atalho[] }[] = [
  { fase: "preparar", titulo: "Antes da festa", itens: ["convites", "programacao", "aparencia"] },
  { fase: "festa", titulo: "Durante a festa", itens: ["convidados", "avisos", "moderacao"] },
  { fase: "laboratorio", titulo: "Depois da festa", itens: ["conteudo", "downloads"] },
];
const ORDEM: Fase[] = ["preparar", "festa", "laboratorio", "revelado"];

export function PainelFases({ name, fase, marcos, semRevelacao, hero, facts, proximo, links, settingsHref, onBack, extra }: PainelFasesProps) {
  const at = semRevelacao && fase === "revelado" ? 2 : ORDEM.indexOf(fase);
  const nomes = semRevelacao ? ["Preparar", "Festa", "Depois", ""] : ["Preparar", "Festa", "Laboratório", "Revelado"];
  const fases = ORDEM.slice(0, semRevelacao ? 3 : 4);
  // o grupo da fase atual sobe; laboratório e revelado usam o mesmo grupo ("Depois da festa")
  const atual = fase === "revelado" ? "laboratorio" : fase;
  const grupos = [...GRUPOS.filter((g) => g.fase === atual), ...GRUPOS.filter((g) => g.fase !== atual)];
  return (
    <div className="scr dz">
      <div className="safe safe--scroll">
        <ScreenHeader onBack={onBack} title={name} action={(
          <Link href={settingsHref} className="rv-icon-btn" aria-label="Ajustes do evento">
            <svg {...svgProps}><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></svg>
          </Link>
        )} />

        <div className="dz-cols">
        <div className="dz-main">
        <ol className="dz-rail" aria-label="Fases do evento">
          {fases.map((f, i) => (
            <li key={f} className={`dz-rail__f${i < at ? " is-done" : ""}${i === at ? " is-now" : ""}`} aria-current={i === at ? "step" : undefined}>
              <i aria-hidden="true" />
              <b>{nomes[i]}</b>
              <span className="dz-rail__m">{marcos[i]}</span>
              {i === at && <span className="rv-sr-only"> (fase atual)</span>}
            </li>
          ))}
        </ol>

        {extra && <div className="stack" style={{ marginTop: "12px" }}>{extra}</div>}

        <section className={`dz-next${proximo.tom === "alerta" ? " dz-next--alerta" : ""}`} aria-labelledby="dz-next-t">
          <span className="dz-next__k">Próximo passo</span>
          <h2 id="dz-next-t" className="dz-next__t">{proximo.titulo}</h2>
          <p className="dz-next__p">{proximo.texto}</p>
          <Link href={proximo.href} className="rv-btn rv-btn--paper rv-btn--sm dz-next__a">{proximo.acao}</Link>
        </section>

        <section className="pr-hero" aria-label={hero.k}>
          <span className="pr-hero-k">{hero.k}</span>
          <b className="pr-hero-n">{hero.n}</b>
          <small>{hero.note}</small>
        </section>
        <dl className="pr-facts">
          <div className="pr-fact"><dt>Convidados</dt><dd><b>{facts.guests}</b><small>{facts.guestsOf}</small></dd></div>
          <div className={`pr-fact${facts.reports > 0 ? " pr-fact--alerta" : ""}`}><dt>Denúncias</dt><dd><b>{facts.reports}</b><small>{facts.reports > 0 ? "para revisar" : "nada a revisar"}</small></dd></div>
        </dl>
        </div>
        <div className="dz-side">
        {grupos.map((g, gi) => (
          <section key={g.fase} aria-labelledby={`dz-g-${g.fase}`}>
            <h2 id={`dz-g-${g.fase}`} className="rv-group-h dz-group-h">
              {g.titulo}{gi === 0 && <span className="dz-agora">agora</span>}
            </h2>
            <div className="pgrid">
              {g.itens.map((k) => (
                <Link key={k} href={links[k].href} className="pcard">
                  <svg {...svgProps} aria-hidden="true">{ICON[k]}</svg>
                  <b>{LABEL[k]}</b>
                  <span className="pcard-sub">{links[k].sub}</span>
                  <i className="pcard-go" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        ))}
        <h2 className="rv-group-h dz-group-h">Conta do evento</h2>
        <div className="pgrid">
          <Link href={links.plano.href} className="pcard">
            <svg {...svgProps} aria-hidden="true">{ICON.plano}</svg>
            <b>Plano</b>
            <span className="pcard-sub">{links.plano.sub}</span>
            <i className="pcard-go" aria-hidden="true" />
          </Link>
        </div>
        </div>
        </div>
      </div>
      <div className="grain" />
    </div>
  );
}

/** Dados de exemplo para a amostra (/dev/direcao): o mesmo evento nas quatro fases. */
export function painelFasesExemplo(fase: Fase): PainelFasesProps {
  const base = "#";
  const links = Object.fromEntries((["convites", "programacao", "aparencia", "convidados", "avisos", "moderacao", "conteudo", "downloads", "plano"] as Atalho[])
    .map((k) => [k, { sub: "", href: base }])) as PainelFasesProps["links"];
  links.convites.sub = "12 links"; links.programacao.sub = "6 momentos"; links.aparencia.sub = "Casamento"; links.plano.sub = "Casamento";
  links.convidados.sub = fase === "preparar" ? "ninguém ainda" : "32 entraram"; links.avisos.sub = fase === "festa" ? "1 agendado" : "nenhum";
  links.moderacao.sub = fase === "festa" ? "2 denúncias" : "nada a revisar"; links.conteudo.sub = fase === "preparar" ? "nenhuma" : "418 fotos";
  links.downloads.sub = fase === "revelado" ? "ZIP pronto" : "depois da revelação";
  const marcos: PainelFasesProps["marcos"] = ["HOJE", "SÁB 16:30", "DOM 02:00", "DOM 12:00"];
  const comum = { name: "Ana & Leo", marcos, links, settingsHref: base, onBack: () => undefined };
  if (fase === "preparar") return { ...comum, fase,
    hero: { k: "Faltam", n: "3 dias", note: "sábado, 14 de março, 16:30" },
    facts: { guests: "0", guestsOf: "de 250", reports: 0 },
    proximo: { titulo: "Espalhe o convite", texto: "Ninguém entrou ainda. Imprima o QR para as mesas ou mande o link no grupo da família.", acao: "Ver convites e QR", href: base } };
  if (fase === "festa") return { ...comum, fase,
    hero: { k: "Fotos guardadas", n: "418", note: "+38 na última hora" },
    facts: { guests: "32", guestsOf: "de 250", reports: 2 },
    proximo: { titulo: "Revise 2 denúncias", texto: "Uma foto e um comentário foram denunciados. Só você vê a denúncia; quem tirou não sabe quem denunciou.", acao: "Abrir moderação", href: base, tom: "alerta" } };
  if (fase === "laboratorio") return { ...comum, fase,
    hero: { k: "No laboratório", n: "418", note: "revelam domingo, 12:00" },
    facts: { guests: "32", guestsOf: "de 250", reports: 0 },
    proximo: { titulo: "Revise antes de revelar", texto: "O filme fechou. Até domingo, 12:00, só você vê as fotos: esconda o que não deve aparecer no álbum.", acao: "Ver as 418 fotos", href: base } };
  return { ...comum, fase,
    hero: { k: "Reveladas", n: "418", note: "de 32 convidados · domingo, 12:00" },
    facts: { guests: "32", guestsOf: "de 250", reports: 0 },
    proximo: { titulo: "Baixe o álbum", texto: "Todas as fotos em alta, num ZIP. Ficam guardadas por 12 meses depois da revelação.", acao: "Baixar todas as fotos", href: base } };
}
