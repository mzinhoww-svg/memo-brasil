import { Simbolo } from "./Simbolo";

/** Assinatura discreta: símbolo do Revela + nome. Nunca maior que 13px. */
export function Signature({ className }: { className?: string }) {
  return (
    <span className={`rv-assinatura ${className ?? ""}`}>
      <span>feito com</span>
      <Simbolo tamanho={16} cor="atual" />
      <strong>Revela</strong>
    </span>
  );
}
