import { executarGestao, listarGestao } from "@/features/blog/servico";

/** Ver o que o Sorank mudou, desfazer uma correção ou tirar um artigo. Mesmo segredo do webhook. */
export const dynamic = "force-dynamic";
export const maxDuration = 30;
export const GET = (req: Request) => listarGestao(req);
export const POST = (req: Request) => executarGestao(req);
