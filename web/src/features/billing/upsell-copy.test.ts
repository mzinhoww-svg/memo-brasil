import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { UpsellOffer } from "./types";
import { fotosDoEvento, textosDoPopup, type ItemDoPopup, type TextosDoPopup } from "./upsell-copy";

const SP = "America/Sao_Paulo";
const de50 = { code: "ate50", amountCents: 990, maxGuests: 50, maxShots: 36 };
const de150 = { code: "ate150", amountCents: 2990, maxGuests: 150, maxShots: 36 };
const comDesconto = (amountCents: number) => ({ ...de150, amountCents, listCents: 2990 });
const presente: UpsellOffer = { kind: "antes_de_pagar", from: de50, to: comDesconto(1990), laterCents: 2000, gift: true, expiresAt: "2026-12-26T13:00:00Z" };
const cheio: UpsellOffer = { kind: "antes_de_pagar", from: de50, to: de150, laterCents: 2000 };
const limite: UpsellOffer = { kind: "limite", current: { maxGuests: 10, maxShots: 10 }, from: de50, to: comDesconto(2392), laterCents: 2000, gift: false, expiresAt: "2026-12-26T00:00:00Z" };

const plano = (s: string) => s.replace(/\s/g, " ");
const item = ({ antes, forte = "", depois = "" }: ItemDoPopup) => plano(antes + forte + depois);
/** Tudo como a pessoa lê, sem espaço especial nem quebra de linha. */
const lido = (offer: UpsellOffer, tz = SP) => {
  const t: TextosDoPopup = textosDoPopup(offer, tz);
  return { balao: t.balao, titulo: plano(t.titulo), itens: t.itens.map(item), precos: t.precos.map((p) => plano([`${p.rotulo}:`, p.de, p.por].filter(Boolean).join(" "))), nota: t.nota && plano(t.nota), aceitar: plano(t.aceitar), segundo: plano(t.segundo) };
};

describe("textosDoPopup antes de pagar", () => {
  it("com o presente", () => {
    expect(lido(presente)).toEqual({
      balao: "Espera aí!",
      titulo: "Por mais R$ 10, cabem 150 convidados",
      itens: ["Cabem 100 convidados a mais", "As mesmas 36 poses para cada um: até 5.400 fotos no filme", "Se aumentar depois, custa R$ 20 a mais"],
      precos: ["Até 50: R$ 9,90", "Até 150: R$ 29,90 R$ 19,90"],
      nota: "Seu presente vale até sábado, 26/12, às 10h",
      aceitar: "Quero 150 por R$ 19,90",
      segundo: "Fico com 50 por R$ 9,90",
    });
  });

  it("sem desconto", () => {
    expect(lido(cheio)).toMatchObject({
      titulo: "Por mais R$ 20, cabem 150 convidados",
      itens: ["Cabem 100 convidados a mais", "As mesmas 36 poses para cada um: até 5.400 fotos no filme", "Pagamento único, sem assinatura"],
      precos: ["Até 50: R$ 9,90", "Até 150: R$ 29,90"],
      nota: "Aumentar depois custa os mesmos R$ 20",
      aceitar: "Quero 150 por R$ 29,90",
    });
  });

  it.each([
    ["20%", 2392, "R$ 14,02", "R$ 23,92"],
    ["15%", 2542, "R$ 15,52", "R$ 25,42"],
  ])("outro desconto (%s): valor quebrado inteiro, e nunca chama de presente", (_nome, amountCents, diferenca, preco) => {
    const t = lido({ ...presente, to: comDesconto(amountCents), gift: false });
    expect(t.titulo).toBe(`Por mais ${diferenca}, cabem 150 convidados`);
    expect(t.nota).toBe("Este preço vale até sábado, 26/12, às 10h");
    expect(t.aceitar).toBe(`Quero 150 por ${preco}`);
  });

  it("o prazo sai no fuso do evento, com minutos só quando há; fuso inválido não derruba", () => {
    expect(lido(presente, "America/Cuiaba").nota).toBe("Seu presente vale até sábado, 26/12, às 9h");
    expect(lido({ ...presente, expiresAt: "2026-12-26T02:30:00Z" }).nota).toBe("Seu presente vale até sexta, 25/12, às 23h30");
    expect(lido({ ...presente, expiresAt: "2026-12-26T04:00:00Z" }).nota).toBe("Seu presente vale até sábado, 26/12, à 1h");
    expect(lido({ ...presente, expiresAt: "2026-12-26T03:00:00Z" }).nota).toBe("Seu presente vale até sábado, 26/12, às 0h");
    expect(lido(presente, "Lugar/Nenhum").nota).toBe("Seu presente vale até sábado, 26/12, às 9h");
  });

  it("poses diferentes entre os planos, ou sem limite: o item das poses sai", () => {
    const semPoses = ["Cabem 100 convidados a mais", "Pagamento único, sem assinatura"];
    expect(lido({ ...cheio, from: { ...de50, maxShots: 24 } }).itens).toEqual(semPoses);
    expect(lido({ ...cheio, from: { ...de50, maxShots: null }, to: { ...de150, maxShots: null } }).itens).toEqual(semPoses);
  });

  it("só diz que aumentar depois é mais caro quando é", () => {
    const t = lido({ ...presente, laterCents: 1000 });
    expect(t.itens.at(-1)).toBe("Pagamento único, sem assinatura");
    expect(lido({ ...cheio, laterCents: 1500 }).nota).toBeNull();
    expect(lido({ ...cheio, laterCents: 2500 }).itens.at(-1)).toBe("Se aumentar depois, custa R$ 25 a mais");
  });

  it("preço não quebra de linha entre o R$ e o número", () => {
    const t = textosDoPopup(presente, SP);
    expect([t.titulo, t.aceitar, t.segundo, ...t.precos.map((p) => p.por)].join(" ")).not.toMatch(/R\$ /);
  });
});

describe("textosDoPopup no painel, quando o grátis enche", () => {
  it("com o desconto de quem lotou", () => {
    expect(lido(limite)).toEqual({
      balao: "A câmera encheu!",
      titulo: "Abra espaço para mais 140 convidados",
      itens: ["De 10 para 150 convidados", "De 10 para 36 poses cada um, inclusive quem já entrou", "O QR e o link continuam os mesmos"],
      precos: ["Até 50: R$ 9,90", "Até 150: R$ 29,90 R$ 23,92"],
      nota: "Este preço vale até sexta, 25/12, às 21h",
      aceitar: "Quero 150 por R$ 23,92",
      segundo: "Quero 50 por R$ 9,90",
    });
  });

  it("com o presente ainda valendo e sem desconto nenhum", () => {
    expect(lido({ ...limite, to: comDesconto(1990), gift: true })).toMatchObject({ nota: "Seu presente vale até sexta, 25/12, às 21h", aceitar: "Quero 150 por R$ 19,90" });
    expect(lido({ ...limite, to: de150 })).toMatchObject({ nota: null, precos: ["Até 50: R$ 9,90", "Até 150: R$ 29,90"] });
  });

  it("sem mais poses para oferecer, o item das poses sai", () => {
    expect(lido({ ...limite, current: { maxGuests: 10, maxShots: 36 } }).itens).toEqual(["De 10 para 150 convidados", "O QR e o link continuam os mesmos"]);
  });
});

describe("fotosDoEvento", () => {
  it("casamento pela câmera ou pelo tipo; o resto usa as de aniversário; os arquivos existem", () => {
    const casamento = fotosDoEvento("casamento", "festa");
    expect(casamento[0]).toContain("landing-casamento-1-480");
    expect(fotosDoEvento("festa", "casamento")).toEqual(casamento);
    const resto = fotosDoEvento("noite", "empresa");
    expect(resto[0]).toContain("landing-aniversario-1-480");
    for (const f of [...casamento, ...resto]) expect(existsSync(`${process.cwd()}/public${f}`), f).toBe(true);
  });
});
