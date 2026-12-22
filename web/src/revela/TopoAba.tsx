import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/revela/Icon";

export interface TopoAbaProps {
  /** Linha pequena com ícone, acima do número ou do título. */
  rotulo?: string;
  icone?: IconName;
  /** Número grande da aba (convidados, fotos, momentos). */
  numero?: string;
  /** A frase da aba: completa o número ("fotos reveladas") ou fala sozinha. */
  titulo: string;
  texto?: string;
  /** Pelúcia à direita. */
  camera?: string;
  /** Botões, medidor ou prévia, na largura toda do bloco. */
  children?: ReactNode;
  testId?: string;
  /** O título é o `h1` da tela (telas sem cabeçalho próprio). */
  h1?: boolean;
}

/**
 * Bloco que abre cada aba do painel, na cor da fase da festa (azul guardada, laranja revelada). Diz o que a aba tem
 * e traz a ação principal dela; o resto da tela fica em cartões neutros.
 */
export function TopoAba({ rotulo, icone, numero, titulo, texto, camera, children, testId, h1 }: TopoAbaProps) {
  const Titulo = h1 ? "h1" : "p";
  return (
    <section className={`topo${numero ? " topo--numero" : ""}`} aria-label={rotulo ?? titulo} data-testid={testId}>
      <div className="topo__texto">
        {rotulo && <p className="topo__k">{icone && <Icon name={icone} decorative size={18} />}{rotulo}</p>}
        <Titulo className="topo__t">{numero && <b>{numero}</b>}{" "}<span>{titulo}</span></Titulo>
        {texto && <p className="topo__p">{texto}</p>}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- pelúcia da turma, WebP até 60 KB */}
      {camera && <img className="topo__camera" src={camera} alt="" />}
      {children && <div className="topo__mais">{children}</div>}
    </section>
  );
}
