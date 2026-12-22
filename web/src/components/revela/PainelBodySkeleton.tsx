import { Espera } from "./Espera";

/** Corpo de uma aba do painel carregando (cabeçalho e abas do quadro já estão na tela). */
export function PainelBodySkeleton({ label = "Abrindo o painel…" }: { label?: string }) {
  return <div className="pf-pad"><Espera label={label} tamanho="bloco" /></div>;
}
