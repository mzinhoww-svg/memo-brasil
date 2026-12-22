// Aviso de revelação por e-mail (Brevo). Lógica pura: sem Deno nem Supabase, para ser testada no Node.
export interface RevealEmailRow { id: string; email: string; optout_token: string; event_title: string; event_code: string }
export interface MailConfig { mode: "brevo" | "console"; apiKey?: string; senderEmail: string; senderName: string; appUrl: string; fetchFn?: typeof fetch; log?: (line: string) => void }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** O link do feed e o de descadastro nunca carregam dados pessoais além do código do evento e do token imprevisível. */
export function buildRevealEmail(row: RevealEmailRow, appUrl: string): { subject: string; html: string; text: string; feedUrl: string; optOutUrl: string } {
  const base = appUrl.replace(/\/+$/, "");
  const feedUrl = `${base}/e/${encodeURIComponent(row.event_code)}`;
  const optOutUrl = `${base}/email/sair?t=${encodeURIComponent(row.optout_token)}`;
  const title = row.event_title;
  const subject = `Revelou. As fotos de ${title} já estão no ar`;
  const text = [
    `Revelou. As fotos de ${title} já estão no ar.`,
    `Abra o feed da festa: ${feedUrl}`,
    "",
    "Você recebeu este aviso porque pediu para ser avisado quando a festa revelasse. É o único e-mail que enviamos sobre ela.",
    `Não quer mais receber? ${optOutUrl}`,
  ].join("\n");
  // Cores literais (o e-mail não lê os tokens): papel, tinta e o laranja de foto revelada, com tinta por cima (6,3:1). Letra do sistema, tabela e sem imagem: abre igual com as imagens bloqueadas.
  const letra = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light only"></head><body style="margin:0;padding:0;background:#ECEEF1;color:#0B0C0F;font-family:${letra}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ECEEF1"><tr><td align="center" style="padding:24px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFFFF;border-radius:18px;overflow:hidden">
<tr><td bgcolor="#FF5B2E" style="background:#FF5B2E;color:#0B0C0F;padding:28px 24px 30px"><p style="margin:0 0 20px;font-size:18px;line-height:22px;font-weight:800">revela</p>
<h1 style="margin:0;font-size:40px;line-height:44px;font-weight:800;letter-spacing:-1px">Revelou.</h1></td></tr>
<tr><td style="padding:24px;color:#0B0C0F"><p style="margin:0 0 22px;font-size:17px;line-height:25px">As fotos de <strong>${esc(title)}</strong> já estão no ar.</p>
<a href="${esc(feedUrl)}" style="display:block;padding:17px 22px;border-radius:999px;background:#0B0C0F;color:#FFFFFF;font-size:17px;line-height:22px;font-weight:700;text-align:center;text-decoration:none">Ver as fotos da festa</a>
<p style="margin:24px 0 0;font-size:13px;line-height:19px;color:#4A4F59">Você recebeu este aviso porque pediu para ser avisado quando a festa revelasse. É o único e-mail que enviamos sobre ela.<br><a href="${esc(optOutUrl)}" style="color:#0B0C0F;display:inline-block;padding:10px 0">Não quero mais receber</a></p></td></tr>
</table></td></tr></table>
</body></html>`;
  return { subject, html, text, feedUrl, optOutUrl };
}

/** Envia um aviso. `console`: só registra (sandbox/desenvolvimento). `brevo`: POST /v3/smtp/email. Devolve null se enviou, ou o motivo da falha. */
export async function sendRevealEmail(row: RevealEmailRow, cfg: MailConfig): Promise<string | null> {
  const mail = buildRevealEmail(row, cfg.appUrl);
  if (cfg.mode === "console") {
    (cfg.log ?? console.log)(`[reveal-email:console] para=${row.email} assunto="${mail.subject}" feed=${mail.feedUrl} sair=${mail.optOutUrl}`);
    return null;
  }
  if (!cfg.apiKey) return "brevo_sem_chave";
  const res = await (cfg.fetchFn ?? fetch)("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cfg.apiKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { email: cfg.senderEmail, name: cfg.senderName },
      to: [{ email: row.email }],
      subject: mail.subject,
      htmlContent: mail.html,
      textContent: mail.text,
      headers: { "List-Unsubscribe": `<${mail.optOutUrl}>` },
    }),
  });
  if (res.ok) return null;
  return `brevo_${res.status}`;
}

/** Processa um lote: cada linha é enviada no máximo uma vez (mark_sent só vale com sent_at nulo). */
export async function processBatch(rows: RevealEmailRow[], cfg: MailConfig, io: { markSent: (id: string) => Promise<boolean>; markFailed: (id: string, reason: string) => Promise<void> }) {
  let sent = 0, failed = 0, skipped = 0;
  for (const row of rows) {
    try {
      const err = await sendRevealEmail(row, cfg);
      if (err) { failed++; await io.markFailed(row.id, err); continue; }
      if (await io.markSent(row.id)) sent++; else skipped++;
    } catch (e) {
      failed++;
      await io.markFailed(row.id, e instanceof Error ? e.message : "erro");
    }
  }
  return { sent, failed, skipped };
}
