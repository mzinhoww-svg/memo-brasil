import { revalidatePath, revalidateTag } from "next/cache";
import { TAG_CORRECOES } from "@/features/blog/dados";
import { caminhoParaRenovar } from "@/features/blog/servico";

/** Tira do cache uma página fixa do site. Chamada pelo webhook, que depois confere a página no ar. */
export const dynamic = "force-dynamic";
export async function POST(req: Request): Promise<Response> {
  const caminho = await caminhoParaRenovar(req);
  if (!caminho) return new Response(null, { status: 401 });
  revalidateTag(TAG_CORRECOES, { expire: 0 });
  revalidatePath(caminho);
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
