// Login do anfitrião pelo WhatsApp. verify_jwt desligado: quem chama está SEM sessão. A prova é a mensagem enviada do próprio número
// (webhook assinado) + o segredo do pedido que só o navegador que começou conhece. Nunca registra telefone, segredo, e-mail nem link.
//   POST {action:"start", phone, marketing?}  → {requestId, secret, waLink, expiresAt?}
//   POST {action:"poll", requestId, secret}    → {status: pendente|expirado|outro_numero|invalido|ok, tokenHash?}
//   POST {action:"link", token}                → {status: ok|expirado|usado|invalido, tokenHash?, path?} (link logado das mensagens)
import { createOptin } from "../_shared/wa-gateway.ts";
import { handleLinkConsume } from "../_shared/wa-link.ts";
import { handleLoginPoll, handleLoginStart, phoneTechnicalEmail } from "../_shared/wa-login.ts";
import { sha256Hex } from "../_shared/wa-optin.ts";
import { adminClient, corsPreflight, corsResponder, logWa, siteOrigin, waConfig } from "../_shared/wa-runtime.ts";

const FN = "whatsapp-login";

Deno.serve(async (req) => {
  const json = corsResponder(req);
  if (req.method === "OPTIONS") return corsPreflight(req);
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body: Record<string, unknown> = {};
  try { body = (await req.json()) as Record<string, unknown>; } catch { return json({ error: "invalid" }, 400); }
  const admin = adminClient();
  const emailFor = async (userId: string) => {
    const { data, error } = await admin.auth.admin.getUserById(userId);
    if (error || !data.user) throw new Error("user");
    if (data.user.email) return data.user.email;
    const email = phoneTechnicalEmail(crypto.randomUUID());
    const upd = await admin.auth.admin.updateUserById(userId, { email, email_confirm: true });
    if (upd.error) throw new Error("email");
    return email;
  };
  const magicLink = async (email: string) => {
    const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
    const hash = data?.properties?.hashed_token;
    if (error || !hash) throw new Error("link");
    return hash;
  };

  try {
    if (body.action === "start") {
      const cfg = waConfig();
      if (!cfg) { logWa(FN, "sem_configuracao"); return json({ error: "indisponivel" }, 503); }
      const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
      const ipHash = ip ? await sha256Hex(`loginwa:${ip}`) : null;
      const r = await handleLoginStart({ phone: body.phone, marketing: body.marketing }, {
        enabled: async () => {
          const { data } = await admin.rpc("login_whatsapp_available");
          return data === true;
        },
        save: async (i) => {
          const { error } = await admin.rpc("login_wa_start", { p_id: i.id, p_secret_hash: i.secretHash, p_phone: i.phone, p_marketing: i.marketing, p_ip_hash: ipHash });
          if (error?.code === "MM006") return "limite";
          if (error) throw new Error("start");
          return "ok";
        },
        createOptin: (i) => createOptin(cfg, i),
        newId: () => crypto.randomUUID(),
        siteOrigin: siteOrigin(),
      });
      logWa(FN, `start:${r.status}`);
      return json(r.body, r.status);
    }

    if (body.action === "poll") {
      const r = await handleLoginPoll({ requestId: body.requestId, secret: body.secret }, {
        claim: async (id, secretHash) => {
          const { data, error } = await admin.rpc("login_wa_claim", { p_id: id, p_secret_hash: secretHash });
          if (error) throw new Error("claim");
          return (data ?? { status: "invalido" }) as { status: "pendente" | "expirado" | "outro_numero" | "invalido" | "ok"; phone?: string };
        },
        findUser: async (phone) => {
          const { data, error } = await admin.rpc("login_wa_user_for_phone", { p_phone: phone });
          if (error) throw new Error("find");
          return typeof data === "string" ? data : null;
        },
        createUser: async (phone) => {
          const { data, error } = await admin.auth.admin.createUser({ phone, phone_confirm: true, email: phoneTechnicalEmail(crypto.randomUUID()), email_confirm: true });
          if (error || !data.user) throw new Error("create");
          return data.user.id;
        },
        emailFor,
        magicLink,
        finish: async (id, userId) => {
          const { error } = await admin.rpc("login_wa_finish", { p_id: id, p_user: userId });
          if (error) throw new Error("finish");
        },
      });
      logWa(FN, `poll:${String(r.body.status ?? r.status)}`);
      return json(r.body, r.status);
    }
    if (body.action === "link") {
      const r = await handleLinkConsume({ token: body.token }, {
        consume: async (tokenHash) => {
          const { data, error } = await admin.rpc("host_link_consume", { p_hash: tokenHash });
          if (error) throw new Error("consume");
          return (data ?? { status: "invalido" }) as { status: "ok" | "expirado" | "usado" | "invalido"; userId?: string; path?: string };
        },
        emailFor,
        magicLink,
      });
      logWa(FN, `link:${String(r.body.status)}`);
      return json(r.body, r.status);
    }
    return json({ error: "invalid" }, 400);
  } catch {
    logWa(FN, "erro");
    return json({ error: "indisponivel" }, 503);
  }
});
