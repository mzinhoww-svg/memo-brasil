import { PainelBodySkeleton } from "@/components/revela/PainelBodySkeleton";

/** Esqueleto do corpo enquanto a rota chega (cabeçalho e abas do quadro já estão na tela). */
export default function Loading() {
  return <PainelBodySkeleton label="Preparando os downloads…" />;
}
