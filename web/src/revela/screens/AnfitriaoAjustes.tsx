"use client";
/* Anfitriao-ajustes.html (17): mesmo markup da referência; dados reais por props (padrão = desenho). */
import { Icon } from "@/components/revela/Icon";
import { Chevron, RowAction, ScreenFoot, ScreenHeader } from "../painel-ui";
import { TopoAba } from "../TopoAba";

export interface AjustesProps {
  name?: string;
  cam?: string;
  plan?: string;
  starts?: string;
  closes?: string;
  reveals?: string;
  film?: string;
  poses?: string;
  feedOn?: boolean;
  /** Mostra "Encerrar o filme agora" (some depois que o evento terminou). */
  canEnd?: boolean;
  onClose?: () => void;
  onMore?: () => void;
  onWrap?: () => void;
  onName?: () => void;
  onPlan?: () => void;
  /** Ausente depois que o evento terminou com fotos: a data não muda mais. */
  onDate?: () => void;
  onCloses?: () => void;
  onReveals?: () => void;
  onFilm?: () => void;
  onPoses?: () => void;
  onFeed?: () => void;
  onEnd?: () => void;
}

export const AJUSTES_REF: Required<AjustesProps> = {
  name: "Ana & Leo", cam: "/revela/turma/landing-casamento.webp", plan: "Casamento, até 250 convidados", starts: "sáb, 14 mar, 16:30", closes: "sáb, 14 mar, 23:59", reveals: "dom, 15 mar, 12:00", film: "35mm", poses: "27 por pessoa", feedOn: true, canEnd: true,
  onClose: () => undefined, onMore: () => undefined, onWrap: () => undefined, onName: () => undefined, onPlan: () => undefined, onDate: () => undefined, onCloses: () => undefined, onReveals: () => undefined, onFilm: () => undefined, onPoses: () => undefined, onFeed: () => undefined, onEnd: () => undefined,
};

export function AnfitriaoAjustes({ name = AJUSTES_REF.name, cam = AJUSTES_REF.cam, plan = AJUSTES_REF.plan, starts = AJUSTES_REF.starts, closes = AJUSTES_REF.closes, reveals = AJUSTES_REF.reveals, film = AJUSTES_REF.film, poses = AJUSTES_REF.poses, feedOn = AJUSTES_REF.feedOn, canEnd = AJUSTES_REF.canEnd, onClose, onMore, onWrap, onName, onPlan, onDate, onCloses, onReveals, onFilm, onPoses, onFeed, onEnd }: AjustesProps = {}) {
  return (
    <>
    <div className="scr">
      <div className="safe">
        <ScreenHeader onBack={onClose} backLabel="Fechar" close title={name} action={(
          <button type="button" className="rv-icon-btn" aria-label="Mais" onClick={onMore}><Icon name="mais" decorative /></button>
        )} />
        <TopoAba titulo={name} texto={`Fecha ${closes}`} camera={cam}>
          <div className="topo__par">
            <button type="button" className="rv-btn" onClick={onName}><Icon name="lapis" decorative size={20} />Editar nome</button>
            <button type="button" className="rv-btn" onClick={onWrap}><Icon name="camera" decorative size={20} />Trocar embalagem</button>
          </div>
        </TopoAba>
        <h2 className="rv-group-h">A festa</h2>
        <div className="rv-group">
          {onDate && (
            <RowAction onClick={onDate}>
              <Icon name="calendario" decorative />
              <div className="rv-row__text"><span className="rv-row__meta">Data da festa</span>{starts}</div>
              <Chevron />
            </RowAction>
          )}
          <RowAction onClick={onCloses}>
            <Icon name="cadeado" decorative />
            <div className="rv-row__text"><span className="rv-row__meta">Fecha</span>{closes}</div>
            <Chevron />
          </RowAction>
          <RowAction onClick={onReveals}>
            <Icon name="agora" decorative />
            <div className="rv-row__text"><span className="rv-row__meta">Revela</span>{reveals}</div>
            <Chevron />
          </RowAction>
        </div>
        <h2 className="rv-group-h">A câmera</h2>
        <div className="rv-group">
          <RowAction onClick={onFilm}>
            <Icon name="imagem" decorative />
            <div className="rv-row__text"><span className="rv-row__meta">Filme</span>{film}</div>
            <Chevron />
          </RowAction>
          <RowAction onClick={onPoses}>
            <Icon name="camera" decorative />
            <div className="rv-row__text"><span className="rv-row__meta">Poses</span>{poses}</div>
            <Chevron />
          </RowAction>
        </div>
        <h2 className="rv-group-h">Os convidados</h2>
        <div className="rv-group">
          <RowAction onClick={onPlan}>
            <Icon name="estrela" decorative />
            <div className="rv-row__text"><span className="rv-row__meta">Plano</span>{plan}</div>
            <Chevron />
          </RowAction>
          <RowAction onClick={onFeed} role="switch" checked={feedOn} label="Feed com curtidas e comentários">
            <Icon name="favoritos" decorative />
            <div className="rv-row__text">Feed com curtidas e comentários</div>
            <span className="rv-caption" aria-hidden="true">{feedOn ? "Ligado" : "Desligado"}</span>
            <span aria-hidden="true" className={feedOn ? "rv-toggle rv-toggle--on" : "rv-toggle"} />
          </RowAction>
          <RowAction onClick={onMore}>
            <Icon name="olho" decorative />
            <div className="rv-row__text">Quem vê, quem baixa e quantos cabem</div>
            <Chevron />
          </RowAction>
        </div>
        {canEnd && (
          <section className="ajustes-fim">
            <h2>Encerrar o filme</h2>
            <p>Ninguém tira mais fotos e a festa segue para a revelação.</p>
            <button type="button" className="rv-btn rv-btn--block rv-btn--destrutivo" onClick={onEnd}>
              <Icon name="cadeado" decorative size={20} />
              Encerrar o filme agora
            </button>
          </section>
        )}
      </div>
      <ScreenFoot />
    </div>
    </>
  );
}
