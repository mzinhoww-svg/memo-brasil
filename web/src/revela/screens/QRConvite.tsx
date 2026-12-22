"use client";
/* QR-convite (25) e Painel-convite-a5 (17k): a placa que vai para a mesa, com o texto na mão de quem faz a festa. */
import { useEffect, useId, useRef, useState } from "react";
import { cx } from "@/components/revela/cx";
import type { Wrap } from "@/domain/options";
import { COR_NOME, CORES, desenharPlaca, FRASE_MAX, PLACA_A, PLACA_L, TEXTO_MAX, type TextoDaPlaca } from "@/features/invitations/placa";
import { qrMatrix } from "@/features/invitations/qr-export";
import { BackButton, PainelFoot, ScreenFoot, svgProps, useEmbedded } from "../painel-ui";

export interface QRConviteProps {
  tipo?: "placa" | "convite";
  nome?: string;
  wrap?: Wrap;
  valor?: TextoDaPlaca;
  frases?: string[];
  mesa?: string;
  mesas?: string[];
  rodape?: string;
  qr?: boolean[][];
  baixando?: boolean;
  erro?: string;
  onClose?: () => void;
  onValor?: (v: TextoDaPlaca) => void;
  onMesa?: (mesa: string) => void;
  onBaixar?: () => void;
  onSoQr?: () => void;
}

const EXEMPLO: TextoDaPlaca = { frase: "Fotografe. Mas não vale espiar.", texto: "Aponte a câmera do celular. As fotos aparecem para todos no domingo, 15 de março, às 12h.", cor: "azul" };
const FRASES = [EXEMPLO.frase, "Esta mesa também é fotógrafa.", "Quem fez a festa não viu tudo. Mostre."];
const QR_EXEMPLO = qrMatrix("https://fotosdocasamento.online/e/TX5EVGS6");

export function QRConvite({ tipo = "placa", nome = "Ana & Leo", wrap = "casamento", valor, frases = FRASES, mesa = "", mesas = [], rodape = "Sem o QR: fotosdocasamento.online/entrar, código TX5EVGS6", qr = QR_EXEMPLO, baixando = false, erro, onClose, onValor, onMesa, onBaixar, onSoQr }: QRConviteProps = {}) {
  const [solto, setSolto] = useState<TextoDaPlaca>(() => (tipo === "convite" ? { ...EXEMPLO, frase: nome } : EXEMPLO));
  const v = valor ?? solto;
  const mudar = (parte: Partial<TextoDaPlaca>) => { const novo = { ...v, ...parte }; if (onValor) onValor(novo); else setSolto(novo); };
  const embedded = useEmbedded();
  const id = useId();
  const tela = useRef<HTMLCanvasElement>(null);
  const [semPrevia, setSemPrevia] = useState(false);
  const { frase, texto, cor } = v;

  useEffect(() => {
    let vale = true;
    const c = tela.current;
    if (c) desenharPlaca(c, { frase, texto, cor, nome, mesa: mesa || undefined, rodape, wrap, qr }, () => vale).then(() => vale && setSemPrevia(false), () => vale && setSemPrevia(true));
    return () => { vale = false; };
  }, [frase, texto, cor, nome, mesa, rodape, wrap, qr]);

  const oQue = tipo === "convite" ? "o convite" : "a placa";
  const acoes = (
    <div className="placa-acoes">
      <button type="button" className="rv-btn rv-btn--block rv-btn--primary rv-press" onClick={onBaixar} disabled={baixando || !frase.trim()} aria-busy={baixando || undefined}>
        {!baixando && <svg {...svgProps}><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>}
        {baixando ? "Preparando…" : `Baixar ${oQue}`}
      </button>
      <button type="button" className="rv-btn rv-btn--secondary rv-press" onClick={onSoQr}>Só o QR code</button>
    </div>
  );

  return (
    <div className="scr">
      <div className="safe">
        <BackButton onBack={onClose} label="Fechar" close />
        <div className="placa-mesa">
          <div className="placa-previa">
            <canvas ref={tela} width={PLACA_L / 2} height={PLACA_A / 2} role="img" aria-label={`Prévia: ${frase} ${texto}`} data-cor={cor} />
            {semPrevia && <p role="alert">Não conseguimos mostrar a prévia. Recarregue a página para tentar de novo.</p>}
          </div>
          <div className="placa-campos">
            <div className="placa-campo">
              <label htmlFor={`${id}-frase`}>Frase grande</label>
              <textarea id={`${id}-frase`} rows={2} maxLength={FRASE_MAX} value={frase} onChange={(e) => mudar({ frase: e.target.value })} aria-describedby={`${id}-conta`} />
              <span id={`${id}-conta`}>{FRASE_MAX - frase.length} letras livres</span>
            </div>
            <div className="placa-ideias" role="group" aria-label="Ideias de frase">
              {frases.map((f) => <button key={f} type="button" className={cx("rv-chip rv-press", f === frase && "on")} aria-pressed={f === frase} onClick={() => mudar({ frase: f })}>{f}</button>)}
            </div>
            <div className="placa-campo">
              <label htmlFor={`${id}-texto`}>Instrução para o convidado</label>
              <textarea id={`${id}-texto`} rows={3} maxLength={TEXTO_MAX} value={texto} onChange={(e) => mudar({ texto: e.target.value })} />
            </div>
            <fieldset className="placa-cores">
              <legend>Cor</legend>
              {CORES.map((c) => (
                <label key={c} data-cor={c}>
                  <input type="radio" name={`${id}-cor`} checked={cor === c} onChange={() => mudar({ cor: c })} />
                  <i aria-hidden="true" />{COR_NOME[c]}
                </label>
              ))}
            </fieldset>
            {mesas.length > 0 && (
              <div className="placa-campo">
                <label htmlFor={`${id}-mesa`}>Mesa</label>
                <select id={`${id}-mesa`} value={mesa} onChange={(e) => onMesa?.(e.target.value)}>
                  <option value="">Todas, com o mesmo QR</option>
                  {mesas.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <span>Com a mesa escolhida, cada foto mostra de que mesa veio.</span>
              </div>
            )}
            <p className="placa-nota">Sai em A5, pronto para a gráfica ou a impressora de casa. Seu texto fica guardado neste aparelho.</p>
            {erro && <p className="placa-nota" role="alert">{erro}</p>}
          </div>
        </div>
        {embedded ? <PainelFoot>{acoes}</PainelFoot> : acoes}
      </div>
      <ScreenFoot />
    </div>
  );
}
