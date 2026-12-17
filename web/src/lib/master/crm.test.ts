import { describe, expect, it } from "vitest";
import { crmRows, messageKind, money, offerText, phoneBR, validCrmFilter, type CrmHostItem } from "./crm";

const now = new Date("2026-12-17T15:00:00Z");
const base: CrmHostItem = {
  userId: "u1", name: "Ana", email: "ana@x.test", provider: "google", accountAt: null, lastSignInAt: null, eventsCount: 2, activeEvents: 1,
  lastEvent: { id: "e1", code: "K7M2QX9P", title: "Casamento", startAt: "2026-12-20T20:00:00Z", endAt: "2026-12-21T04:00:00Z", planCode: "gratis", planName: "Grátis", source: "gratis" },
  whatsapp: { state: "confirmado", phone: "5565999115757", at: null },
  offersOptin: { on: true, phone: "5565999115757", at: null, revokedAt: null },
  offer: { kind: "boas_vindas", percent: 20, expiresAt: "2026-12-18T15:00:00Z", state: "ativa" },
  messages: { sent: 1, pending: 1, lastKind: "ativ_criado", lastSentAt: "2026-12-17T12:00:00Z" },
  payments: { paid: 0, paidCents: 0 },
};

describe("CRM dos anfitriões", () => {
  it("telefone do Brasil formatado; outros com +", () => {
    expect(phoneBR("5565999115757")).toBe("(65) 99911-5757");
    expect(phoneBR("556533221100")).toBe("(65) 3322-1100");
    expect(phoneBR("351912345678")).toBe("+351912345678");
    expect(phoneBR(null)).toBe("—");
  });
  it("filtro da URL: só os conhecidos", () => {
    expect(validCrmFilter("saiu")).toBe("saiu");
    expect(validCrmFilter("x")).toBeUndefined();
    expect(validCrmFilter(undefined)).toBeUndefined();
  });
  it("linha: evento +outros, WhatsApp, desconto e régua", () => {
    const [r] = crmRows([base], now);
    expect(r.event).toBe("Casamento +1");
    expect(r.wa.label).toBe("Confirmado");
    expect(r.phone).toBe("(65) 99911-5757");
    expect(r.offer).toBe("20% até amanhã 11:00");
    expect(r.offerKind).toBe("Presente de boas-vindas (72 h)");
    expect(r.messages).toBe("1 enviada · 1 na fila");
    expect(r.lastMessage).toBe("Câmera pronta · hoje 08:00");
    expect(r.paid).toBe("—");
    expect(r.plan).toBe("Grátis");
  });
  it("quem pediu SAIR fica sem número; pago em reais", () => {
    const [r] = crmRows([{ ...base, whatsapp: { state: "saiu", phone: null, at: null }, offersOptin: { on: false, phone: null, at: null, revokedAt: null },
      payments: { paid: 1, paidCents: 2990 }, lastEvent: { ...base.lastEvent!, planCode: "ate150", planName: "Até 150 convidados", source: "pago" } }], now);
    expect(r.wa.label).toBe("Pediu SAIR");
    expect(r.phone).toBe("—");
    expect(r.paid).toBe(money(2990));
    expect(r.plan).toBe("Até 150 convidados");
  });
  it("oferta usada/vencida e tipo de mensagem desconhecido", () => {
    expect(offerText({ ...base.offer!, state: "usada" })).toBe("20% usado");
    expect(offerText({ ...base.offer!, state: "vencida" })).toBe("20% vencido");
    expect(messageKind("regua_nova")).toBe("regua_nova");
  });
});
