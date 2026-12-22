"use client";
/* Anfitriao-convidados.html (17b): mesmo markup da referência; dados reais por props (padrão = desenho). */
import { Icon } from "@/components/revela/Icon";
import { ScreenHeader, RowAction, ScreenFoot, svgProps } from "../painel-ui";
import { TopoAba } from "../TopoAba";

export interface GuestRow { id: string; initial: string; name: string; meta: string; used: number; shots: number | null; blocked?: boolean }
export interface AnfitriaoConvidadosProps {
  /** Quantos entraram e de quantos ("de 100 convidados entraram"). */
  joined?: string;
  joinedOf?: string;
  /** "12 fotos reveladas". */
  photos?: string;
  pct?: number;
  guests?: GuestRow[];
  /** Título da lista: "Fotografando agora" só durante a festa. */
  heading?: string;
  /** Quantos lugares ainda não foram usados; 0 ou ausente omite o grupo. */
  missing?: number;
  missingMeta?: string;
  onBack?: () => void;
  onInvite?: () => void;
  onRemind?: () => void;
  onGuest?: (id: string) => void;
}

export const CONVIDADOS_REF: Required<AnfitriaoConvidadosProps> = {
  joined: "32", joinedOf: "de 50 convidados entraram", photos: "418 fotos no filme", pct: 64,
  guests: [
    { id: "a", initial: "B", name: "Bia Moraes", meta: "última pose há 2 min", used: 24, shots: 27 },
    { id: "b", initial: "L", name: "Leo Antunes", meta: "noivo", used: 19, shots: 27 },
    { id: "c", initial: "T", name: "Tia Lu", meta: "filme acabou", used: 27, shots: 27 },
    { id: "d", initial: "R", name: "Rafa Costa", meta: "entrou às 21:40", used: 11, shots: 27 },
  ],
  heading: "Fotografando agora", missing: 18, missingMeta: "Mandar o convite de novo",
  onBack: () => undefined, onInvite: () => undefined, onRemind: () => undefined, onGuest: () => undefined,
};

export function AnfitriaoConvidados({ joined = CONVIDADOS_REF.joined, joinedOf = CONVIDADOS_REF.joinedOf, photos = CONVIDADOS_REF.photos, pct = CONVIDADOS_REF.pct, guests = CONVIDADOS_REF.guests, heading = CONVIDADOS_REF.heading, missing = CONVIDADOS_REF.missing, missingMeta = CONVIDADOS_REF.missingMeta, onBack, onInvite, onRemind, onGuest }: AnfitriaoConvidadosProps = {}) {
  const vazio = guests.length === 0;
  return (
    <>
    <div className="scr">
      <div className="safe">
        <ScreenHeader onBack={onBack} action={(
          <button type="button" className="rv-icon-btn" aria-label="Convidar" onClick={onInvite}>
            <svg {...svgProps}>
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        )} />
        {vazio ? (
          <TopoAba titulo="Ninguém entrou ainda" texto="Mande o convite ou deixe o QR na mesa. Quem entrar aparece aqui na hora." camera="/revela/turma/landing-oi.webp">
            <button type="button" className="rv-btn rv-btn--primary rv-btn--block" onClick={onInvite}>Chamar convidados</button>
          </TopoAba>
        ) : (
          <TopoAba rotulo="Quem está na festa" icone="pessoas" numero={joined} titulo={joinedOf} texto={photos}>
            {pct > 0 && <div className="meter"><i style={{ width: `${pct}%` }} /></div>}
          </TopoAba>
        )}
        {guests.length > 0 && <h2 className="rv-group-h">{heading}</h2>}
        {guests.length > 0 && <div className="rv-group rv-rise">
          {guests.map((g) => (
            <RowAction key={g.id} onClick={onGuest ? () => onGuest(g.id) : undefined}>
              <span className="avatar avatar--sm">
                {g.initial}
              </span>
              <div className="rv-row__text">
                {g.name}
                <span className="rv-row__meta">
                  {g.meta}
                </span>
                {g.shots !== null && !g.blocked && <span className="gfilme" aria-hidden="true"><i style={{ width: `${Math.min(100, (g.used / g.shots) * 100)}%` }} /></span>}
              </div>
              <span className="gpose">
                <b>
                  {g.used}
                </b>
                {g.shots === null ? "" : `/${g.shots}`}
              </span>
            </RowAction>
          ))}
        </div>}
        {missing > 0 && (
          <>
            <h2 className="rv-group-h">Lugares livres</h2>
            <div className="rv-group rv-rise">
              <RowAction onClick={onRemind}>
                <Icon name="pessoas" decorative />
                <div className="rv-row__text">
                  {missing === 1 ? "Cabe mais 1 convidado" : `Cabem mais ${missing} convidados`}
                  <span className="rv-row__meta">{missingMeta}</span>
                </div>
                <span className="rv-row__end"><Icon name="enviar" decorative /></span>
              </RowAction>
            </div>
          </>
        )}
      </div>
      <ScreenFoot />
    </div>
    </>
  );
}
