import { FichaCarregando } from "@/revela/master/ficha";

/** M21 · carregando. Vindo da lista, o título já é o nome tocado; por link direto, o da área. */
export default function Loading() {
  return <FichaCarregando area="Eventos" cols={3} />;
}
