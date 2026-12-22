import { Suspense } from "react";
import { FichaCarregando } from "@/revela/master/ficha";
import { EventoConteudo } from "./EventoConteudo";

/** M21 · detalhe do evento; enquanto carrega, o esqueleto da M21-c (com o nome tocado na lista; por link direto, "Eventos"). */
export default function Detalhe({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<FichaCarregando area="Eventos" cols={3} />}><EventoConteudo params={params} /></Suspense>;
}
