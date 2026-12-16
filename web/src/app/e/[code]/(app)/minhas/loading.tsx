import { CvSkeleton } from "@/revela/convidado/CvSkeleton";

/** Esqueleto enquanto a rota chega: a mesma moldura da tela final (título grande, blocos, abas). */
export default function Loading() {
  return <CvSkeleton variant="fotos" label="Carregando suas fotos…" />;
}
