import { Simbolo, type CorDoSimbolo } from "./Simbolo";

/** Marca completa: símbolo e "revela" em Dela. `tamanho` é o lado do símbolo (mínimo 24 px); a palavra acompanha. */
export function Logo({ tamanho = 40, cor, className = "" }: { tamanho?: number; cor?: CorDoSimbolo; className?: string }) {
  const lado = Math.max(24, tamanho);
  return (
    <span className={`rv-marca ${className}`.trim()} style={{ fontSize: `${(lado * 0.675) / 16}rem` }}>
      <Simbolo tamanho={lado} cor={cor} />
      <span>revela</span>
    </span>
  );
}
