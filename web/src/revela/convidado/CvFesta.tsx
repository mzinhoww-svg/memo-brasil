"use client";
import { useState, type ReactNode, type Ref, type UIEvent } from "react";
import { popHeart } from "@/lib/motion/use-moments";
import { Odo } from "../Odo";
import { CvScreen, type CvTabBarProps } from "./CvShell";
import { CvPrint, type CvPhoto } from "./CvPrint";
import { Mascote } from "../Mascote";
import { FaseTag } from "@/components/revela/FaseTag";
import { IcAgenda, IcAviso, IcBaixar, IcCadeado, IcComentario, IcCompartilhar, IcCoracao, IcGrade, IcLista, IcMais, IcSeta } from "./icons";

export interface CvFestaBase {
  /** "Sáb, 14 mar" */
  stamp: string;
  title: string;
  live: boolean;
  /** hora do começo ("19:00") enquanto a festa não começou: no lugar de "ao vivo" */
  startsAt?: string;
  /** P2: "Revela dom, 12:00" (antes) ou "Revelou dom, 12:00" (depois) */
  revealLine: string;
  /** aviso do anfitrião em vigor */
  notice?: string;
  /** resumo da programação: o que está acontecendo e o próximo */
  agenda?: { now?: string; next?: string };
  onAgenda?: () => void;
  tabs: CvTabBarProps;
  /** linha do anfitrião vendo como convidado (volta ao painel) */
  hostBar?: ReactNode;
}

function Kicker({ stamp, live, startsAt }: { stamp: string; live: boolean; startsAt?: string }) {
  if (startsAt) return <span>{stamp} · começa às {startsAt}</span>;
  return <>{live && <i className="rv-live-dot" aria-hidden="true" />}<span>{stamp}{live ? " · ao vivo" : ""}</span></>;
}

function AgendaRow({ agenda, onAgenda }: Pick<CvFestaBase, "agenda" | "onAgenda">) {
  if (!agenda?.now && !agenda?.next) return null;
  return (
    <div className="cv-list" style={{ marginTop: "var(--space-3)" }}>
      <button type="button" className="cv-row rv-press" onClick={onAgenda}>
        <span className="cv-row__icon"><IcAgenda /></span>
        <span className="cv-row__text">
          <span>{agenda.now ? `Agora: ${agenda.now}` : `Próximo: ${agenda.next}`}</span>
          {agenda.now && agenda.next && <small>Depois: {agenda.next}</small>}
        </span>
        <span className="rv-sr-only">Ver a programação</span>
        <span className="cv-row__chev"><IcSeta /></span>
      </button>
    </div>
  );
}

function Notice({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div className="cv-block cv-note" role="note" style={{ marginTop: "var(--space-3)" }}>
      <span className="cv-note__icon"><IcAviso /></span>
      <div><span className="cv-label">Do anfitrião</span><p>{text}</p></div>
    </div>
  );
}

export interface CvFestaLabProps extends CvFestaBase {
  photos: number;
  guests: number;
  countdown: { h: number; m: number; s: number } | null;
  /** poses que restam; null = sem limite */
  poses: number | null;
  total: number | null;
  /** fotos na fila do aparelho, esperando subir */
  queue?: number;
  /** linha extra no fim (aviso pelo WhatsApp) */
  extra?: ReactNode;
}

/** Festa antes da revelação. Estrutura dominante (DESIGN 6.8): quantidade no azul + contagem + poses da pessoa. */
export function CvFestaLab(p: CvFestaLabProps) {
  const longe = (p.countdown?.h ?? 0) >= 48; // a dois dias ou mais, conta em dias
  return (
    <CvScreen title={p.title} kicker={<Kicker stamp={p.stamp} live={p.live} startsAt={p.startsAt} />} sub={<><FaseTag fase="guardada" /> <b>{p.revealLine}</b></>} tabs={p.tabs}>
      {p.hostBar}
      <section className="festa-filme" aria-labelledby="cv-lab-n">
        <span className="festa-filme__k">No filme da festa</span>
        <h2 id="cv-lab-n" className="festa-filme__h">
          <span className="festa-filme__n">{p.photos.toLocaleString("pt-BR")}</span>
          <span>{` ${p.photos === 1 ? "foto" : "fotos"} de ${p.guests} ${p.guests === 1 ? "convidado" : "convidados"}`}</span>
        </h2>
        <p>Ninguém vê antes. Nem quem tirou.</p>
        <Mascote nome="guardada" largura={138} />
      </section>
      {p.countdown && (
        <section className="cv-block festa-hora" aria-label="Quando revela">
          <p className="cv-label">O filme abre em</p>
          <div className="cv-count" role="timer" aria-label={longe ? `Revela em ${Math.floor(p.countdown.h / 24)} dias e ${p.countdown.h % 24} horas` : `Revela em ${p.countdown.h} horas e ${p.countdown.m} minutos`}>
            {longe ? <><div><Odo value={Math.floor(p.countdown.h / 24)} padText /><span>dias</span></div>
            <div><Odo value={p.countdown.h % 24} padText /><span>horas</span></div>
            <div><Odo value={p.countdown.m} padText /><span>min</span></div></> : <><div><Odo value={p.countdown.h} padText /><span>horas</span></div>
            <div><Odo value={p.countdown.m} padText /><span>min</span></div>
            <div><Odo value={p.countdown.s} padText /><span>seg</span></div></>}
          </div>
        </section>
      )}
      {p.poses !== null && (
        <section className="cv-block festa-poses" aria-label="Seu filme">
          {p.poses > 0 ? (
            <p className="festa-poses__h"><b className="cv-num">{p.poses}</b> {p.poses === 1 ? "pose restante" : "poses restantes"}{p.total !== null && <small className="cv-num">{`${p.total - p.poses} de ${p.total} ${p.total - p.poses === 1 ? "tirada" : "tiradas"}`}</small>}</p>
          ) : (
            <p className="festa-poses__h">Acabou o filme.<small>{p.total === 1 ? "Sua pose está guardada" : `Suas ${p.total} poses estão guardadas`} no filme. Agora é esperar a revelação.</small></p>
          )}
          {/* um quadro por pose: azul com cadeado na que já foi, vazio na que falta. Rolo muito grande fica só no número */}
          {p.total !== null && p.total <= 40 && (
            <div className="tira" aria-hidden="true">
              {Array.from({ length: p.total }, (_, i) => (i < p.total! - p.poses! ? <i key={i} className="tira__cheio"><IcCadeado /></i> : <i key={i} />))}
            </div>
          )}
        </section>
      )}
      {p.queue ? (
        <div className="cv-block cv-queue" role="status" style={{ marginTop: "var(--space-3)" }}>
          <span className="cv-queue__n cv-num" aria-hidden="true">{p.queue}</span>
          <p>{p.queue === 1 ? "1 foto na fila para subir" : `${p.queue} fotos na fila para subir`}<small>Ficam guardadas neste celular e sobem sozinhas, mesmo se o sinal cair.</small></p>
        </div>
      ) : null}
      <Notice text={p.notice} />
      <AgendaRow agenda={p.agenda} onAgenda={p.onAgenda} />
      {p.extra && <div style={{ marginTop: "var(--space-3)" }}>{p.extra}</div>}
    </CvScreen>
  );
}

export interface CvFestaReveladaProps extends CvFestaBase {
  photos: CvPhoto[];
  total: number;
  people: { id: string; name: string; avatar: string }[];
  onOpen: (id: string) => void;
  onLike: (id: string) => void;
  onComments: (id: string) => void;
  onShare: (id: string) => void;
  onDownload?: (id: string) => void;
  onMore: (id: string) => void;
  /** o anfitrião vê as fotos antes da hora: para os convidados elas continuam guardadas */
  guardada?: boolean;
  /** botão da retrospectiva, quando aberta */
  retro?: ReactNode;
  /** filtro por pessoa controlado de fora (as fotos já chegam filtradas) */
  who?: string;
  onWho?: (id: string) => void;
  view?: "lista" | "grade";
  onView?: (v: "lista" | "grade") => void;
  /** fim da lista: sentinela da paginação, recados, convite */
  after?: ReactNode;
  scrollRef?: Ref<HTMLDivElement>;
  onScroll?: (e: UIEvent<HTMLDivElement>) => void;
}

const likes = (n: number) => (n === 0 ? "Nenhuma curtida ainda" : n === 1 ? "1 curtida" : `${n} curtidas`);
const comments = (n: number) => (n === 1 ? "Ver o comentário" : `Ver os ${n} comentários`);

/** Festa depois da revelação: quem fotografou, e as fotos impressas uma abaixo da outra (ou em grade). */
export function CvFestaRevelada(p: CvFestaReveladaProps) {
  const [whoState, setWhoState] = useState("t");
  const [viewState, setViewState] = useState<"lista" | "grade">("lista");
  const who = p.who ?? whoState;
  const setWho = p.onWho ?? setWhoState;
  const view = p.view ?? viewState;
  const setView = p.onView ?? setViewState;
  const shown = p.onWho || who === "t" ? p.photos : p.photos.filter((x) => x.author === p.people.find((y) => y.id === who)?.name);
  return (
    <CvScreen title={p.title} kicker={<Kicker stamp={p.stamp} live={p.live} startsAt={p.startsAt} />} sub={<><FaseTag fase={p.guardada ? "guardada" : "revelada"} /> <b>{p.revealLine}</b></>} tabs={p.tabs} scrollRef={p.scrollRef} onScroll={p.onScroll}>
      {p.hostBar}
      {p.notice && <p className="festa-recado" role="note"><IcAviso /><span className="rv-sr-only">Do anfitrião: </span>{p.notice}</p>}
      <AgendaRow agenda={p.agenda} onAgenda={p.onAgenda} />
      {p.retro}
      <section className="cv-section festa-fotos" aria-labelledby="cv-fotos-h">
        <div className="cv-section__h">
          {p.total > 0 && who === "t" ? <h2 id="cv-fotos-h" className="cv-num">{`${p.total.toLocaleString("pt-BR")} ${p.total === 1 ? "foto" : "fotos"}${p.people.length > 0 ? ` de ${p.people.length} ${p.people.length === 1 ? "pessoa" : "pessoas"}` : ""}`}{p.guardada && <small className="cv-sub">Só você vê por enquanto</small>}</h2>
            : <h2 id="cv-fotos-h" className="cv-num">{who === "t" ? "0 fotos" : `${shown.length} de ${p.people.find((y) => y.id === who)?.name}`}</h2>}
          {shown.length > 0 && <div className="row" style={{ gap: 4 }}>
            <button type="button" className={`cv-iconbtn${view === "lista" ? "" : " cv-iconbtn--ghost"}`} aria-pressed={view === "lista"} aria-label="Ver em lista" onClick={() => setView("lista")}><IcLista /></button>
            <button type="button" className={`cv-iconbtn${view === "grade" ? "" : " cv-iconbtn--ghost"}`} aria-pressed={view === "grade"} aria-label="Ver em grade" onClick={() => setView("grade")}><IcGrade /></button>
          </div>}
        </div>
        <div className="cv-people cv-people--nomes" role="group" aria-label="Fotos de quem">
          <button type="button" className="cv-person rv-press" aria-pressed={who === "t"} onClick={() => setWho("t")}>Todas</button>
          {p.people.map((x) => (
            <button key={x.id} type="button" className="cv-person rv-press" aria-pressed={who === x.id} onClick={() => setWho(x.id)}>{x.name}</button>
          ))}
        </div>
        {view === "grade" ? (
          <div className="cv-grid" data-testid="feed-grade">
            {shown.map((x, i) => <CvPrint key={x.id} id={x.id} src={x.thumb} alt={`Abrir a foto de ${x.author}, ${x.pose}`} capRight={x.author} onOpen={() => p.onOpen(x.id)} flat eager={i < 9} />)}
          </div>
        ) : shown.map((x, i) => (
          <article key={x.id} className="cv-post" data-post-id={x.id} aria-label={`Foto de ${x.author}, ${x.pose}`}>
            <div className="cv-post__h">
              <span className="cv-avatar" aria-hidden="true">{x.avatar}</span>
              <div className="cv-post__who"><b>{x.author}</b><span>{x.pose}</span></div>
              <button type="button" className="cv-iconbtn cv-iconbtn--ghost" aria-label={`Mais opções da foto de ${x.author}`} onClick={() => p.onMore(x.id)}><IcMais /></button>
            </div>
            <CvPrint id={x.id} src={x.thumb} alt={`Abrir a foto de ${x.author}`} capLeft={x.stamp} capRight={x.author} onOpen={() => p.onOpen(x.id)} eager={i < 2} />
            <div className="cv-post__acts">
              <button type="button" className="cv-act rv-press" aria-pressed={x.liked} aria-label="Curtir" onClick={(e) => { if (!x.liked) popHeart(e); p.onLike(x.id); }}><IcCoracao /></button>
              <button type="button" className="cv-act rv-press" aria-label="Comentar" onClick={() => p.onComments(x.id)}><IcComentario /></button>
              <button type="button" className="cv-act rv-press" aria-label="Compartilhar o evento" onClick={() => p.onShare(x.id)}><IcCompartilhar /></button>
              <span className="grow" />
              {p.onDownload && <button type="button" className="cv-act rv-press" aria-label="Baixar em alta" onClick={() => p.onDownload?.(x.id)}><IcBaixar /></button>}
            </div>
            <p className="cv-post__meta"><b className="cv-num">{likes(x.likes)}</b></p>
            {x.caption && <p className="cv-post__meta"><b>{x.author}</b> {x.caption}</p>}
            {x.comments > 0 && <button type="button" className="cv-post__more" onClick={() => p.onComments(x.id)}>{comments(x.comments)}</button>}
          </article>
        ))}
        {shown.length === 0 && (
          <div className="cv-empty"><Mascote nome="festa" largura={300} /><h3>{p.live ? "Ainda sem fotos." : "O filme veio vazio."}</h3><p>{p.live ? "Viu alguma coisa boa? Fotografe. Ela entra aqui na hora." : "Ninguém fotografou nesta festa."}</p></div>
        )}
        {p.after}
      </section>
    </CvScreen>
  );
}
