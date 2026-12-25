import { indexNowVale } from "@/features/blog/dados";

export const dynamic = "force-dynamic";

/** `/<chave>.txt` na raiz (rewrite em next.config.ts): responde só para a chave do IndexNow em uso e nunca diz qual é. */
export async function GET(_: Request, { params }: { params: Promise<{ chave: string }> }): Promise<Response> {
  const { chave } = await params;
  const vale = /^[A-Za-z0-9-]{8,128}$/.test(chave) && (await indexNowVale(chave).catch(() => false));
  return new Response(vale ? chave : "Not found", { status: vale ? 200 : 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
