import { describe, expect, it } from "vitest";
import { inviteMessage, type InviteEvent } from "./message";

const H = 3_600_000;
const START = Date.UTC(2027, 2, 13, 22, 0); // sáb, 13 mar, 19h em São Paulo
const ev = (over: Partial<InviteEvent> = {}): InviteEvent => ({
  title: "Emy & Igor", code: "XXWPJK6H", category: "casamento", startAt: START, durationHours: 6,
  shotsPerPerson: 24, revealEnabled: true, revealAt: START + 30 * H, revealedAt: null, timezone: "America/Sao_Paulo", ...over,
});
const URL_ = "https://fotosdocasamento.online/e/XXWPJK6H";

describe("mensagem de convite", () => {
  it("antes: convida pelo tipo de evento, dia, poses, surpresa, link e código", () => {
    const t = inviteMessage(ev(), URL_, START - 5 * 24 * H);
    expect(t).toContain("💍 No casamento *Emy & Igor*");
    expect(t).toContain("sábado, 13 de março");
    expect(t).toContain("*24 poses*");
    expect(t).toContain("sem baixar aplicativo");
    expect(t).toContain("só são reveladas depois");
    expect(t).toContain(`👉 ${URL_}`);
    expect(t).toContain("fotosdocasamento.online/entrar com o código *XXWPJK6H*");
  });
  it("muda o começo por categoria e tira a surpresa quando não há revelação", () => {
    const t = inviteMessage(ev({ category: "festa", revealEnabled: false, shotsPerPerson: null }), URL_, START - 24 * H);
    expect(t).toContain("🎉 Na festa *Emy & Igor*");
    expect(t).toContain("Pode fotografar à vontade");
    expect(t).not.toContain("revelad");
  });
  it("durante: chama para fotografar já", () => {
    const t = inviteMessage(ev(), URL_, START + H);
    expect(t).toMatch(/^📸 \*Emy & Igor\* está acontecendo agora!/);
    expect(t).toContain("surpresa garantida");
  });
  it("depois: data da revelação ou álbum pronto", () => {
    expect(inviteMessage(ev(), URL_, START + 7 * H)).toContain("serão reveladas em 15 de março");
    expect(inviteMessage(ev({ revealedAt: START + 30 * H }), URL_, START + 31 * H)).toContain("foram reveladas!");
  });
});
