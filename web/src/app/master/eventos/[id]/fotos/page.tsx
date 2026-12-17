import { Suspense } from "react";
import { MasterStatePage } from "@/revela/master";
import { FotosConteudo } from "./FotosConteudo";

/** Master · todas as fotos de uma festa, independente de anfitrião, revelação ou moderação. Só o master. */
export default function FotosDoEvento({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string }> }) {
  return <Suspense fallback={<MasterStatePage area="Eventos" variant="loading" cols={3} />}><FotosConteudo params={params} searchParams={searchParams} /></Suspense>;
}
