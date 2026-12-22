"use client";
/* Painel-downloads.html (17h): mesmo markup da referência; dados reais por props (padrão = desenho). */
import Link from "next/link";
import { Icon } from "@/components/revela/Icon";
import { ScreenHeader, ScreenFoot } from "../painel-ui";
import { TopoAba } from "../TopoAba";

export interface PainelDownloadsProps {
  /** `count` é o número grande; sem fotos, o bloco vira convite para voltar depois. */
  zip?: { count: string; desc: string; /** 0–100 enquanto prepara; ausente = pronto para baixar */ pct?: number; progressText?: string; disabled?: boolean };
  csv?: { desc: string; disabled?: boolean };
  retro?: { desc: string; /** destino quando a retrospectiva já abre; ausente = indisponível */ href?: string };
  /** Resultado ou erro da última ação. */
  message?: { text: string; error?: boolean };
  note?: string;
  onBack?: () => void;
  onZip?: () => void;
  onCsv?: () => void;
}

export const DOWNLOADS_REF = {
  zip: { count: "418", desc: "1,2 GB. Vão os originais, com o filme aplicado.", pct: 64, progressText: "Preparando… 64%" },
  csv: { desc: "32 pessoas, com nome, mesa e fotos tiradas" },
  retro: { desc: "Disponível depois da revelação" },
  note: "As fotos ficam guardadas por 90 dias depois do fim da festa.",
};

export function PainelDownloads({ zip = DOWNLOADS_REF.zip, csv = DOWNLOADS_REF.csv, retro = DOWNLOADS_REF.retro, message, note = DOWNLOADS_REF.note, onBack, onZip, onCsv }: PainelDownloadsProps = {}) {
  const preparing = zip.pct !== undefined;
  return (
    <>
    <div className="scr">
      <div className="safe">
        <ScreenHeader onBack={onBack} title="Downloads" />
        {zip.count === "0" ? (
          <TopoAba titulo="Nada para baixar ainda" texto="Quando a festa tiver fotos, o álbum inteiro sai daqui de uma vez." camera="/revela/turma/dormindo.webp" />
        ) : (
          <TopoAba rotulo="O álbum inteiro" icone="imagem" numero={zip.count} titulo={zip.count === "1" ? "foto para baixar" : "fotos para baixar"} texto={zip.desc}>
            {preparing ? (
              <div className="topo__andamento">
                <div className="meter"><i style={{ width: `${zip.pct}%` }} /></div>
                <p>{zip.progressText}</p>
              </div>
            ) : onZip && (
              <button type="button" className="rv-btn rv-btn--block rv-btn--primary" onClick={onZip} disabled={zip.disabled} aria-disabled={zip.disabled || undefined}>
                <Icon name="baixar" decorative />
                Baixar todas as fotos
              </button>
            )}
          </TopoAba>
        )}
        <h2 className="rv-group-h">Também dá para levar</h2>
        <div className="dl">
          <div className="dl-ico"><Icon name="pessoas" decorative /></div>
          <div className="dl-texto"><b>Lista de convidados</b><span className="rv-caption">{csv.desc}</span></div>
          <button type="button" className="rv-btn rv-btn--sm" onClick={onCsv} disabled={csv.disabled} aria-label="Baixar lista de convidados em CSV">Baixar</button>
        </div>
        <div className="dl">
          <div className="dl-ico"><Icon name="play" decorative /></div>
          <div className="dl-texto"><b>Retrospectiva</b><span className="rv-caption">{retro.desc}</span></div>
          {retro.href && <Link href={retro.href} className="rv-btn rv-btn--sm">Abrir</Link>}
        </div>
        <div className="grow" />
        {message && <p className="rv-caption center" role={message.error ? "alert" : "status"} style={message.error ? { "color": "var(--danger)" } : undefined}>{message.text}</p>}
        <p className="rv-caption center">
          {note}
        </p>
      </div>
      <ScreenFoot />
    </div>
    </>
  );
}
