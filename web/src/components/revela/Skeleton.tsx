import { Espera } from "./Espera";

/** Parte da tela carregando, com o texto do que está acontecendo. */
export function Skeleton({ label }: { label: string }) {
  return <Espera label={label} tamanho="bloco" />;
}
