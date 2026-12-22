"use client";
/* Painel-excluir.html (17j): mesmo markup da referência; dados reais por props (padrão = desenho). */
import { Icon } from "@/components/revela/Icon";
import { BackButton, ScreenFoot, useEmbedded } from "../painel-ui";

export interface PainelExcluirProps {
  name?: string;
  photos?: number;
  /** Texto digitado; o botão só vale quando for igual ao nome. */
  value?: string;
  enabled?: boolean;
  /** Mostra "Encerrar o filme sem excluir" (some depois que o evento terminou). */
  canEnd?: boolean;
  busy?: boolean;
  error?: string;
  onValue?: (value: string) => void;
  onDelete?: () => void;
  onEnd?: () => void;
  onBack?: () => void;
}

export function PainelExcluir({ name = "Ana & Leo", photos = 418, value = "Ana & Le", enabled = false, canEnd = true, busy = false, error, onValue, onDelete, onEnd, onBack }: PainelExcluirProps = {}) {
  const embedded = useEmbedded();
  const Title = embedded ? "h2" : "h1";
  return (
    <>
    <div className="scr">
      <div className="safe">
        <BackButton onBack={onBack} />
        <div className="excluir">
          <span className="excluir__ico"><Icon name="lixeira" decorative size={26} /></span>
          <Title className="rv-title">{`Excluir ${name}?`}</Title>
          <p>Some para todo mundo, na hora, e não dá para desfazer:</p>
          <ul>
            {photos > 0 && <li>{photos === 1 ? "a foto da festa" : `as ${photos.toLocaleString("pt-BR")} fotos`}</li>}
            <li>os comentários</li>
            <li>a lista de convidados e os convites</li>
          </ul>
          {photos > 0 && <p>Baixe as fotos antes, na aba Downloads.</p>}
        </div>
        <p className="excluir__confirma">Digite o nome do evento para confirmar</p>
        <label className="rv-field">
          <input value={onValue ? value : undefined} defaultValue={onValue ? undefined : value} onChange={onValue ? (e) => onValue(e.target.value) : undefined} aria-label="Nome do evento" autoComplete="off" />
        </label>
        {error && <p className="rv-caption" role="alert" style={{ "color": "var(--danger)", "marginTop": "8px" }}>{error}</p>}
        <div className="grow" />
        <div className="stack">
          <button type="button" className="rv-btn rv-btn--block rv-btn--destrutivo-final" aria-disabled={!enabled || busy ? true : undefined} aria-busy={busy || undefined} onClick={enabled && !busy ? onDelete : undefined}>
            <Icon name="lixeira" decorative size={20} />
            {busy ? "Excluindo…" : "Excluir para sempre"}
          </button>
          {canEnd && (
            <button type="button" className="rv-btn rv-btn--block" onClick={onEnd}>
              Encerrar o filme sem excluir
            </button>
          )}
        </div>
      </div>
      <ScreenFoot />
    </div>
    </>
  );
}
