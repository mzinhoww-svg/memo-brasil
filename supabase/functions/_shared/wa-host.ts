// Avisos ao ANFITRIÃO por WhatsApp (puro, sem Deno): subject do opt-in, textos e o pedido de opt-in.
// A fila e as regras de quem pode receber ficam no banco (host_claim_batch); aqui só se monta o texto e o link.
import { WaGatewayError } from "./wa-gateway.ts";
import { cleanTitle } from "./wa-optin.ts";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const HOST_SUBJECT_RE = new RegExp(`^host\\.(${UUID})$`, "i");

/** `host.<user_id>`: conta do anfitrião, sem dado pessoal (o do convidado é `<evento>.<usuário>`). */
export const hostSubjectId = (userId: string) => `host.${userId}`;
export function parseHostSubject(s: unknown): { userId: string } | null {
  if (typeof s !== "string" || s.length > 120) return null;
  const m = HOST_SUBJECT_RE.exec(s);
  return m ? { userId: m[1].toLowerCase() } : null;
}

export type HostItem = {
  id: number; kind: string; phone: string | null; host_name: string | null; event_id: string;
  event_title: string; event_code: string; plan_code: string | null; attempts: number;
  /** só nas ofertas (kind oferta_*): prazo e valores do plano de 150 com o desconto, vindos do banco na retirada */
  offer_expires_at?: string | null; offer_amount_cents?: number | null; offer_list_cents?: number | null;
  /** oferta do próximo evento: percentual do desconto guardado na conta */
  offer_percent?: number | null;
  /** aviso "revelou": fotos do álbum e convidados que entraram */
  stat_photos?: number | null; stat_guests?: number | null;
};

const SAIR = "Para parar os avisos, responda SAIR.";
/** WhatsApp de vendas: dúvida sobre plano/pagamento vai para uma pessoa (este número só envia avisos). */
export const SALES_WA = "https://wa.me/5565996227110";
const DUVIDAS = `Dúvidas? Fale com a gente: ${SALES_WA}`;
const firstName = (name: string | null) => cleanTitle(name).split(" ")[0];
const greet = (name: string | null) => (firstName(name) ? `Oi, ${firstName(name)}!` : "Oi!");

/** Reabre o plano do evento com a mesma faixa já escolhida; um toque gera a cobrança nova (Pix vencido não volta). */
export function recoveryLink(origin: string, i: Pick<HostItem, "event_id" | "plan_code" | "kind">): string {
  const q = new URLSearchParams();
  if (i.plan_code) q.set("plano", i.plan_code);
  q.set("utm_source", "whatsapp"); q.set("utm_medium", "recuperacao"); q.set("utm_campaign", i.kind);
  return `${origin}/painel/${i.event_id}/plano?${q.toString()}`;
}

/** Link do painel do evento com a origem marcada (ativação do evento grátis). */
export function eventLink(origin: string, i: Pick<HostItem, "event_id" | "kind">, page: "qr" | "plano"): string {
  const q = new URLSearchParams({ utm_source: "whatsapp", utm_medium: "ativacao", utm_campaign: i.kind });
  return `${origin}/painel/${i.event_id}/${page}?${q.toString()}`;
}

/** Lista de eventos do anfitrião (de onde se cria o próximo), com a origem marcada. */
export function eventsLink(origin: string, i: Pick<HostItem, "kind">): string {
  const q = new URLSearchParams({ utm_source: "whatsapp", utm_medium: "oferta", utm_campaign: i.kind });
  return `${origin}/eventos?${q.toString()}`;
}

/** Downloads do álbum no painel, com a origem marcada (aviso "revelou"). */
export function albumLink(origin: string, i: Pick<HostItem, "event_id" | "kind">): string {
  const q = new URLSearchParams({ utm_source: "whatsapp", utm_medium: "ativacao", utm_campaign: i.kind });
  return `${origin}/painel/${i.event_id}/downloads?${q.toString()}`;
}

/** Link do plano de 150 com a origem marcada (ofertas da régua). */
export function offerLink(origin: string, i: Pick<HostItem, "event_id" | "kind">): string {
  const q = new URLSearchParams({ plano: "ate150", utm_source: "whatsapp", utm_medium: "oferta", utm_campaign: i.kind });
  return `${origin}/painel/${i.event_id}/plano?${q.toString()}`;
}

const nf = (n: number) => n.toLocaleString("pt-BR");
const plural = (n: number, one: string, many: string) => `${nf(n)} ${n === 1 ? one : many}`;
const brl = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
/** "sexta, 19/12, às 14h" (ou "às 14h30") no horário de Brasília (UTC-3, sem horário de verão desde 2019). */
export function brDeadline(iso: string): string | null {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  const d = new Date(t - 3 * 3600_000);
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const min = d.getUTCMinutes();
  return `${WEEKDAYS[d.getUTCDay()]}, ${dd}/${mm}, às ${d.getUTCHours()}h${min ? String(min).padStart(2, "0") : ""}`;
}

/** Valores da oferta vindos do banco; null = sem oferta (ou dados incompletos: a oferta não entra). */
function offerTerms(i: HostItem): { amount: number; list: number; until: string } | null {
  const amount = i.offer_amount_cents, list = i.offer_list_cents;
  const until = i.offer_expires_at ? brDeadline(i.offer_expires_at) : null;
  return amount && list && amount < list && until ? { amount, list, until } : null;
}

/** "sábado, 16/01" no horário de Brasília (prazo em dia, sem hora). */
export function brDay(iso: string): string | null {
  const full = brDeadline(iso);
  return full ? full.split(", às")[0] : null;
}

/** Caminho (sem o domínio) da tela que a mensagem abre. null = tipo sem texto. */
export function hostTarget(i: Pick<HostItem, "event_id" | "plan_code" | "kind">): string | null {
  switch (i.kind) {
    case "pedido_1h": case "pedido_24h": return recoveryLink("", i);
    case "ativ_criado": case "ativ_3d": case "ativ_vespera": return eventLink("", i, "qr");
    case "ativ_limite": return eventLink("", i, "plano");
    case "oferta_presente": return offerLink("", i);
    case "revelou": return albumLink("", i);
    case "oferta_proximo": return eventsLink("", i);
    default: return null;
  }
}

/** Qual prévia o link logado mostra no WhatsApp (/entrar/link/<chave>?v=...): o que a mensagem abre. */
export function hostLinkVariant(kind: string): "qr" | "plano" | "pagamento" | null {
  switch (kind) {
    case "pedido_1h": case "pedido_24h": return "pagamento";
    case "ativ_criado": case "ativ_3d": case "ativ_vespera": return "qr";
    case "ativ_limite": case "oferta_presente": return "plano";
    default: return null; // revelou e oferta_proximo: prévia comum
  }
}

/** Textos da Coordenação (textos-app-conversao.md, seções 2 e 3), com o contato de vendas e a saída por SAIR. null = tipo sem texto.
 *  `link`: link que entra já logado (/entrar/link/<chave>) no lugar do link comum; sem ele vai o link comum da mesma tela. */
export function buildHostMessage(i: HostItem, origin: string, link?: string): string | null {
  const target = hostTarget(i);
  if (target === null) return null;
  const url = link ?? `${origin}${target}`;
  const title = cleanTitle(i.event_title);
  // link sozinho na linha (o toque fica fácil e a prévia mostra a tela certa); rodapé igual em todas
  const foot = `\n\n${DUVIDAS}\n${SAIR}`;
  const nome = title ? `"${title}"` : "do seu evento";
  switch (i.kind) {
    case "pedido_1h":
      return `${greet(i.host_name)} O pagamento da câmera ${nome} não foi concluído. Quer tentar de novo? É um toque:\n${url}${foot}`;
    case "pedido_24h":
      return `${firstName(i.host_name) ? `${firstName(i.host_name)}, a` : "A"} câmera ${nome} continua pronta te esperando. Se preferir, siga no plano grátis e mude depois.\n\nRetomar o pagamento:\n${url}${foot}`;
    // ---- ativação do evento grátis (seção 3)
    case "ativ_criado":
      return `Sua câmera ${nome} está pronta! 🎉\n\nPróximo passo: imprima o QR e coloque nas mesas. Os convidados fotografam pelo celular, sem baixar nada.\n\nVer o QR:\n${url}${foot}`;
    case "ativ_3d":
      return `Faltam 3 dias para ${title ? `"${title}"` : "o seu evento"}! 📸 Já espalhou o QR? Dica: um em cada mesa e um na entrada.\n\nVer o QR:\n${url}${foot}`;
    case "ativ_vespera": {
      // régua, texto 2: com o presente valendo (o banco decide e manda os valores), a véspera lembra dele na MESMA mensagem
      const offer = offerTerms(i);
      const gift = offer
        ? `\n\nE o seu presente ainda vale: até 150 convidados por ${brl(offer.amount)} em vez de ${brl(offer.list)}, só até ${offer.until}.\n\nAtivar o presente:\n${origin}${offerLink("", i)}`
        : "";
      return `Amanhã é o grande dia${title ? `: ${title}` : ""}! 🎉 Já colocou o QR nas mesas? Na hora, os convidados apontam a câmera do celular e fotografam, sem baixar nada.\n\nVer o QR:\n${url}${gift}${foot}`;
    }
    // limite do grátis atingido durante o evento (a oferta nasce no banco no mesmo instante e vale pelo menos 48 h)
    case "ativ_limite":
      return `Sua festa está bombando! 🎉 O plano grátis ${title ? `de "${title}" ` : ""}chegou ao limite de 10 convidados.\n\nLibere mais convidados e mais poses com desconto nas próximas 48 horas:\n${url}${foot}`;
    // régua de ofertas, texto 1: presente de boas-vindas (só para quem marcou "Quero receber ofertas"; o banco confere na retirada)
    case "oferta_presente": {
      const offer = offerTerms(i);
      if (!offer) return null;
      return `${greet(i.host_name)} A câmera ${nome} está no plano grátis, com até 10 convidados.\n\nSe a festa for maior, separei um presente: até 150 convidados por ${brl(offer.amount)} em vez de ${brl(offer.list)}. Vale até ${offer.until}.\n\nAtivar o presente:\n${url}${foot}`;
    }
    // régua, texto 3 (serviço): o álbum revelou
    case "revelou": {
      const fotos = i.stat_photos ?? 0, convidados = i.stat_guests ?? 0;
      const numeros = fotos > 0
        ? ` São ${plural(fotos, "foto", "fotos")}${convidados > 0 ? ` de ${plural(convidados, "convidado", "convidados")}` : ""}.`
        : "";
      return `${greet(i.host_name)} O álbum ${nome} revelou! 🎉${numeros}\n\nBaixe todas as fotos e compartilhe com quem estava lá:\n${url}${foot}`;
    }
    // régua, texto 4 (oferta): 30 dias depois, desconto no próximo evento (guardado na conta, entra sozinho ao criar)
    case "oferta_proximo": {
      const pct = i.offer_percent, until = i.offer_expires_at ? brDay(i.offer_expires_at) : null;
      if (!pct || !until) return null;
      return `${firstName(i.host_name) ? `${firstName(i.host_name)}, tem` : "Tem"} outra festa chegando? Seu próximo evento no Revela sai com ${pct}% de desconto se você criar até ${until}. O desconto entra sozinho, sem código.\n\nCriar o próximo evento:\n${url}${foot}`;
    }
    default:
      return null;
  }
}

// ---------------------------------------------------------------- pedido de opt-in (o anfitrião manda a mensagem pelo WhatsApp)
export type HostOptinDeps = {
  userId: string | null;
  status: () => Promise<{ enabled: boolean }>;
  rateLimit: (userId: string) => Promise<boolean>;
  siteOrigin: string;
  createOptin: (i: { subjectId: string; replyText: string; messageTemplate: string }) => Promise<{ waLink: string; expiresAt?: string }>;
};

export async function handleHostOptinRequest(d: HostOptinDeps): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!d.userId) return { status: 401, body: { error: "unauthorized" } };
  let st: { enabled: boolean };
  try { st = await d.status(); } catch { return { status: 503, body: { error: "indisponivel" } }; }
  if (!st.enabled) return { status: 503, body: { error: "indisponivel" } };
  if (!(await d.rateLimit(d.userId))) return { status: 429, body: { error: "muitas_tentativas" } };
  try {
    const r = await d.createOptin({
      subjectId: hostSubjectId(d.userId),
      replyText: `Pronto! Avisos do Revela ativados ✅ Você vai receber por aqui os lembretes do seu evento e do pagamento. ${SAIR} Seus eventos: ${d.siteOrigin}/eventos`,
      messageTemplate: "Quero receber os avisos do meu evento no Revela. Código: {{code}}",
    });
    return { status: 200, body: { waLink: r.waLink, ...(r.expiresAt ? { expiresAt: r.expiresAt } : {}) } };
  } catch (e) {
    if (e instanceof WaGatewayError) return { status: 502, body: { error: "gateway_indisponivel" } };
    throw e;
  }
}
