import { describe, expect, it, vi } from "vitest";
import { brDeadline, buildHostMessage, eventLink, handleHostOptinRequest, hostLinkVariant, offerLink, hostSubjectId, parseHostSubject, recoveryLink, SALES_WA, type HostItem } from "./wa-host";
import { parseSubjectId } from "./wa-optin";
import { runDispatch } from "./wa-dispatch";

const O = "https://fotosdocasamento.online";
const item = (over: Partial<HostItem> = {}): HostItem => ({
  id: 7, kind: "pedido_1h", phone: "5565999990000", host_name: "Ana", event_id: "11111111-1111-4111-8111-111111111111",
  event_title: "Casamento Ana e Beto", event_code: "AB23CD45", plan_code: "ate150", attempts: 1, ...over,
});

describe("subject do anfitrião", () => {
  const uid = "22222222-2222-4222-8222-222222222222";
  it("host.<user_id> ida e volta, sem dado pessoal", () => {
    expect(hostSubjectId(uid)).toBe(`host.${uid}`);
    expect(parseHostSubject(`host.${uid}`)).toEqual({ userId: uid });
  });
  it("não confunde com o subject do convidado (evento.usuário)", () => {
    expect(parseHostSubject(`${uid}.${uid}`)).toBeNull();
    expect(parseSubjectId(`host.${uid}`)).toBeNull();
    expect(parseHostSubject("host.lixo")).toBeNull();
  });
});

describe("mensagens de recuperação de pedido", () => {
  it("link reabre o plano do evento com a faixa escolhida e marca a origem", () => {
    expect(recoveryLink(O, item())).toBe(`${O}/painel/11111111-1111-4111-8111-111111111111/plano?plano=ate150&utm_source=whatsapp&utm_medium=recuperacao&utm_campaign=pedido_1h`);
  });
  it("1 h: nome, link e saída; sem promessa de atendimento por resposta", () => {
    const t = buildHostMessage(item(), O)!;
    expect(t).toMatch(/^Oi, Ana!/);
    expect(t).toContain("não foi concluído. Quer tentar de novo? É um toque:\n");
    expect(t).toContain(recoveryLink(O, item()));
    expect(t).toContain("responda SAIR");
    expect(t).not.toMatch(/responde esta mensagem/);
    expect(t).toContain("Dúvidas? Fale com a gente: https://wa.me/5565996227110");
  });
  it("24 h: nome do evento e a opção de seguir no grátis", () => {
    const t = buildHostMessage(item({ kind: "pedido_24h" }), O)!;
    expect(t).toContain('a câmera "Casamento Ana e Beto" continua pronta');
    expect(t).toContain("siga no plano grátis");
    expect(t).toContain("utm_campaign=pedido_24h");
    expect(t).toContain(SALES_WA);
    expect(t).toContain("responda SAIR");
  });
  it("sem nome: saudação neutra; título com aspas/quebras é limpo", () => {
    expect(buildHostMessage(item({ host_name: null }), O)).toMatch(/^Oi!/);
    expect(buildHostMessage(item({ kind: "pedido_24h", event_title: 'A "B"\n\nC' }), O)).toContain('"A B C"');
  });
  it("tipo desconhecido não vira mensagem", () => {
    expect(buildHostMessage(item({ kind: "outro" }), O)).toBeNull();
  });
  it("o laço de envio comum aceita os itens do anfitrião", async () => {
    const send = vi.fn(async () => ({ id: "gw" }));
    const mark = vi.fn(async () => undefined);
    const r = await runDispatch<HostItem>({
      enabled: async () => true, claim: async () => [item()], send, mark, revoke: async () => undefined,
      sleep: async () => undefined, siteOrigin: O, batch: 4, hourlyCap: 55, maxAttempts: 5, build: buildHostMessage,
    });
    expect(r.sent).toBe(1);
    expect(send).toHaveBeenCalledWith({ phone: "5565999990000", text: buildHostMessage(item(), O) });
    expect(mark).toHaveBeenCalledWith(item(), "enviado", { gatewayId: "gw" });
  });
});

describe("ativação do evento grátis", () => {
  const ev = (kind: string, over: Partial<HostItem> = {}) => item({ kind, plan_code: null, ...over });
  it("logo depois de criar: QR com origem marcada, contato e saída", () => {
    const t = buildHostMessage(ev("ativ_criado"), O)!;
    expect(t).toMatch(/^Sua câmera "Casamento Ana e Beto" está pronta!/);
    expect(t).toContain(`${O}/painel/11111111-1111-4111-8111-111111111111/qr?utm_source=whatsapp&utm_medium=ativacao&utm_campaign=ativ_criado`);
    expect(t).toContain(SALES_WA);
    expect(t).toContain("responda SAIR");
  });
  it("3 dias antes e véspera falam do QR", () => {
    expect(buildHostMessage(ev("ativ_3d"), O)).toMatch(/^Faltam 3 dias para "Casamento Ana e Beto"! 📸 Já espalhou o QR\?/);
    const v = buildHostMessage(ev("ativ_vespera"), O)!;
    expect(v).toMatch(/^Amanhã é o grande dia: Casamento Ana e Beto!/);
    expect(v).toContain("sem baixar nada.\n\nVer o QR:\n");
    expect(v).toContain("/qr?");
  });
  it("limite atingido: oferta de 20% por 48 h e link do plano", () => {
    const t = buildHostMessage(ev("ativ_limite"), O)!;
    expect(t).toMatch(/^Sua festa está bombando! 🎉 O plano grátis de "Casamento Ana e Beto" chegou ao limite de 10 convidados\./);
    expect(t).toContain("com desconto nas próximas 48 horas:\n");
    expect(t).toContain(eventLink(O, ev("ativ_limite"), "plano"));
  });
  it("o antigo aviso do dia seguinte não gera mais texto", () => {
    expect(buildHostMessage(ev("ativ_dia_seguinte"), O)).toBeNull();
  });
  it("sem título: frase neutra; nenhuma mensagem tem dado de convidado", () => {
    expect(buildHostMessage(ev("ativ_3d", { event_title: "" }), O)).toMatch(/^Faltam 3 dias para o seu evento!/);
    for (const k of ["ativ_criado", "ativ_3d", "ativ_vespera", "ativ_limite"]) {
      expect(buildHostMessage(ev(k), O)).not.toContain("5565999990000");
    }
  });
});

describe("régua de ofertas, texto 1: presente do grátis", () => {
  const of = (over: Partial<HostItem> = {}) =>
    item({ kind: "oferta_presente", plan_code: null, offer_amount_cents: 1990, offer_list_cents: 2990, offer_expires_at: "2026-12-19T17:00:00Z", ...over });
  it("preço do presente, preço cheio, prazo em Brasília e link do plano de 150", () => {
    const t = buildHostMessage(of(), O)!;
    expect(t).toBe(
      'Oi, Ana! A câmera "Casamento Ana e Beto" está no plano grátis, com até 10 convidados.\n\n' +
      "Se a festa for maior, separei um presente: até 150 convidados por R$ 19,90 em vez de R$ 29,90. Vale até sábado, 19/12, às 14h.\n\n" +
      `Ativar o presente:\n${O}/painel/11111111-1111-4111-8111-111111111111/plano?plano=ate150&utm_source=whatsapp&utm_medium=oferta&utm_campaign=oferta_presente\n\n` +
      `Dúvidas? Fale com a gente: ${SALES_WA}\nPara parar os avisos, responda SAIR.`,
    );
    expect(hostLinkVariant("oferta_presente")).toBe("plano");
    expect(offerLink("", of())).toMatch(/^\/painel\/.+\/plano\?plano=ate150&/);
  });
  it("texto 2: a véspera lembra do presente na mesma mensagem, com o link do plano", () => {
    const v = buildHostMessage(of({ kind: "ativ_vespera" }), O, "https://x.test/entrar/link/abc?v=qr")!;
    expect(v).toMatch(/^Amanhã é o grande dia: Casamento Ana e Beto!/);
    expect(v).toContain("Ver o QR:\nhttps://x.test/entrar/link/abc?v=qr\n\nE o seu presente ainda vale: até 150 convidados por R$ 19,90 em vez de R$ 29,90, só até sábado, 19/12, às 14h.");
    expect(v).toContain(`Ativar o presente:\n${O}/painel/11111111-1111-4111-8111-111111111111/plano?plano=ate150&utm_source=whatsapp&utm_medium=oferta&utm_campaign=ativ_vespera\n\nDúvidas?`);
    const semOferta = buildHostMessage(item({ kind: "ativ_vespera", plan_code: null }), O)!;
    expect(semOferta).not.toContain("presente");
    expect(buildHostMessage(of({ kind: "ativ_vespera", offer_amount_cents: null }), O)).toBe(semOferta);
  });
  it("sem valores ou sem desconto: não manda", () => {
    expect(buildHostMessage(of({ offer_amount_cents: null }), O)).toBeNull();
    expect(buildHostMessage(of({ offer_amount_cents: 2990 }), O)).toBeNull();
    expect(buildHostMessage(of({ offer_expires_at: null }), O)).toBeNull();
  });
  it("prazo: minutos quando houver e virada do dia no fuso de Brasília", () => {
    expect(brDeadline("2026-12-18T02:30:00Z")).toBe("quinta, 17/12, às 23h30");
    expect(brDeadline("x")).toBeNull();
  });
});

describe("pedido de opt-in do anfitrião", () => {
  const base = {
    userId: "22222222-2222-4222-8222-222222222222",
    status: vi.fn(async () => ({ enabled: true })),
    rateLimit: vi.fn(async () => true),
    siteOrigin: O,
    createOptin: vi.fn(async () => ({ waLink: "https://wa.me/5565000000000?text=x", expiresAt: "2026-11-22T10:00:00Z" })),
  };
  it("gera o link wa.me com subject host.<user_id> e texto próprio de anfitrião", async () => {
    const r = await handleHostOptinRequest(base);
    expect(r).toEqual({ status: 200, body: { waLink: "https://wa.me/5565000000000?text=x", expiresAt: "2026-11-22T10:00:00Z" } });
    const arg = (base.createOptin.mock.calls[0] as unknown as [{ subjectId: string; replyText: string; messageTemplate: string }])[0];
    expect(arg.subjectId).toBe("host.22222222-2222-4222-8222-222222222222");
    expect(arg.messageTemplate).toContain("{{code}}");
    expect(arg.replyText).toContain("SAIR");
    expect(arg.replyText).toContain(`${O}/eventos`);
  });
  it("sem sessão: 401; recurso desligado: 503; muitas tentativas: 429", async () => {
    expect((await handleHostOptinRequest({ ...base, userId: null })).status).toBe(401);
    expect((await handleHostOptinRequest({ ...base, status: async () => ({ enabled: false }) })).status).toBe(503);
    expect((await handleHostOptinRequest({ ...base, rateLimit: async () => false })).status).toBe(429);
  });
});

describe("régua, textos 3 e 4: álbum revelou e próximo evento", () => {
  it("texto 3: revelou com fotos e convidados e o link dos downloads", () => {
    const t = buildHostMessage(item({ kind: "revelou", plan_code: null, stat_photos: 1234, stat_guests: 1 }), O)!;
    expect(t).toBe(
      'Oi, Ana! O álbum "Casamento Ana e Beto" revelou! 🎉 São 1.234 fotos de 1 convidado.\n\n' +
      `Baixe todas as fotos e compartilhe com quem estava lá:\n${O}/painel/11111111-1111-4111-8111-111111111111/downloads?utm_source=whatsapp&utm_medium=ativacao&utm_campaign=revelou\n\n` +
      `Dúvidas? Fale com a gente: ${SALES_WA}\nPara parar os avisos, responda SAIR.`,
    );
    expect(buildHostMessage(item({ kind: "revelou", plan_code: null, stat_photos: 0, stat_guests: 0 }), O)).toMatch(/revelou! 🎉\n\nBaixe/);
    expect(hostLinkVariant("revelou")).toBeNull();
  });
  it("texto 4: 15% no próximo evento, prazo em dia e link dos eventos", () => {
    const t = buildHostMessage(item({ kind: "oferta_proximo", plan_code: null, offer_percent: 15, offer_expires_at: "2027-01-16T13:00:00Z" }), O)!;
    expect(t).toBe(
      "Ana, tem outra festa chegando? Seu próximo evento no Revela sai com 15% de desconto se você criar até sábado, 16/01. O desconto entra sozinho, sem código.\n\n" +
      `Criar o próximo evento:\n${O}/eventos?utm_source=whatsapp&utm_medium=oferta&utm_campaign=oferta_proximo\n\n` +
      `Dúvidas? Fale com a gente: ${SALES_WA}\nPara parar os avisos, responda SAIR.`,
    );
    expect(buildHostMessage(item({ kind: "oferta_proximo", plan_code: null }), O)).toBeNull();
  });
});
