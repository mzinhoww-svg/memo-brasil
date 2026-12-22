"use client";
/* Painel-convites.html (17e): mesmo markup da referência; dados reais por props (padrão = desenho). */
import { Icon } from "@/components/revela/Icon";
import { QrSvg, ScreenHeader, RowAction, ScreenFoot, svgProps } from "../painel-ui";
import { TopoAba } from "../TopoAba";

export interface InviteRow { id: string; label: string; meta: string; off?: boolean }
export interface PainelConvitesProps {
  rows?: InviteRow[];
  onBack?: () => void;
  onNew?: () => void;
  onRow?: (id: string) => void;
  onPrint?: () => void;
}

export const CONVITES_REF: InviteRow[] = [
  { id: "geral", label: "Link da festa", meta: "14 entraram" },
  { id: "m1", label: "Mesa 1, Família da noiva", meta: "6 entraram, limite 10" },
  { id: "m2", label: "Mesa 2, Família do noivo", meta: "5 entraram, limite 10" },
  { id: "m4", label: "Mesa 4, Amigos da faculdade", meta: "7 entraram, limite 10" },
  { id: "m7", label: "Mesa 7, Trabalho", meta: "0 entraram, limite 8" },
  { id: "old", label: "Link antigo do WhatsApp", meta: "Revogado", off: true },
];

export function PainelConvites({ rows = CONVITES_REF, onBack, onNew, onRow, onPrint }: PainelConvitesProps = {}) {
  return (
    <>
    <div className="scr">
      <div className="safe">
        <ScreenHeader onBack={onBack} title="Convites e mesas" action={(
          <button type="button" className="rv-icon-btn" aria-label="Novo convite" onClick={onNew}>
            <svg {...svgProps}>
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        )} />
        <TopoAba rotulo="Para imprimir" icone="qr" titulo="Placa para as mesas" texto="Escreva a frase, escolha a cor e baixe pronta para a gráfica.">
          <div className="topo__placa" aria-hidden="true"><QrSvg size={92} /></div>
          <button type="button" className="rv-btn rv-btn--block rv-btn--primary" onClick={onPrint}>Fazer a placa</button>
        </TopoAba>
        <h2 className="rv-group-h">Um link por mesa</h2>
        <p className="rv-caption conv-nota">Cada foto sai com a mesa de quem tirou.</p>
        <div className="rv-group conv-lista">
          {rows.map((r) => (
            <RowAction key={r.id} className={r.off ? "rv-row inv-off" : "rv-row"} onClick={onRow ? () => onRow(r.id) : undefined}>
              <Icon name={r.id === "geral" ? "enviar" : "qr"} decorative />
              <div className="rv-row__text">
                {r.label}
                <span className="rv-row__meta">
                  {r.meta}
                </span>
              </div>
              <span className="rv-row__end"><Icon name="mais" decorative /></span>
            </RowAction>
          ))}
        </div>
      </div>
      <ScreenFoot />
    </div>
    </>
  );
}
