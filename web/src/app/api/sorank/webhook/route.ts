import { receberWebhook } from "@/features/blog/servico";

/** Webhook do Sorank (contrato versão 2): sem sessão; o segredo é SORANK_WEBHOOK_SECRET. */
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const POST = (req: Request) => receberWebhook(req);
