import { describe, expect, it } from "vitest";
import { PRIVACY_VERSION, TERMS_VERSION } from "./consent";
import { LEGAL_UPDATED_AT, PRIVACY_TEXT, PRIVACY_UPDATED_AT, TERMS_TEXT, type LegalSection } from "./legal-text";

const flat = (sections: LegalSection[]) => sections.flatMap((s) => [s.title, ...s.blocks.flat()]).join("\n");

describe("textos legais (Termos 2026-12-09-v3, Política 2026-12-09-v5)", () => {
  it("têm onze seções cada, numeradas", () => {
    for (const t of [TERMS_TEXT, PRIVACY_TEXT]) {
      expect(t).toHaveLength(11);
      t.forEach((s, i) => expect(s.title.startsWith(`${i + 1}. `)).toBe(true));
    }
  });
  it("a versão vigente do código é a do texto publicado", () => {
    expect(TERMS_VERSION).toBe("2026-12-09-v3");
    expect(PRIVACY_VERSION).toBe("2026-12-09-v5");
    expect(LEGAL_UPDATED_AT).toBe("9 de dezembro de 2026");
    expect(PRIVACY_UPDATED_AT).toBe("9 de dezembro de 2026");
  });
  it("seção 11: busca facial opcional, com aceite separado, 12 meses e processamento nos EUA", () => {
    const p = flat(PRIVACY_TEXT);
    expect(p).toContain("consentimento específico e destacado (art. 11, I, da LGPD)");
    expect(p).toContain("no máximo, 12 meses após o envio");
    expect(p).toContain("Estados Unidos");
    expect(flat(TERMS_TEXT)).toContain("autorização específica e separada, dada em caixa própria (nunca pré-marcada)");
  });
  it("WhatsApp guardado na conta e novidades só com autorização separada, que se desliga em Você", () => {
    const p = flat(PRIVACY_TEXT);
    const t = flat(TERMS_TEXT);
    expect(p).toContain("preenchido automaticamente nos próximos eventos");
    expect(p).toContain("em caixa própria e nunca pré-marcada (consentimento, art. 7º, I, e art. 8º da LGPD)");
    expect(p).toContain("Sem essa autorização, não enviamos propaganda.");
    expect(p).toContain("até você apagá-lo em Você");
    expect(t).toContain("Novidades e ofertas do Revela só são enviadas com uma autorização separada");
  });
  it("seção 6: medição de acesso sem cookies, sem IP, respeitando Não rastrear, com retenção de 400 dias", () => {
    const p = flat(PRIVACY_TEXT);
    expect(p).toContain("Medição de acesso, sem cookies");
    expect(p).toContain("Não guardamos o seu IP");
    expect(p).toContain("Respeitamos o sinal \"Não rastrear\"");
    expect(p).toContain("apagados em até 400 dias");
  });
  it("publicam os prazos de retenção: 90 dias de disponibilidade e exclusão em até 30 dias", () => {
    const t = flat(TERMS_TEXT);
    const p = flat(PRIVACY_TEXT);
    expect(t).toContain("As fotografias ficam disponíveis por 90 dias após o encerramento do evento.");
    expect(t).toContain("a exclusão do armazenamento ativo ocorrerá em até 30 dias");
    expect(p).toContain("As fotografias ficam disponíveis por 90 dias após o encerramento do evento.");
    expect(p).toContain("a exclusão do armazenamento ativo é concluída em até 30 dias");
    expect(p).toContain("eliminadas em até 30 dias adicionais à exclusão do armazenamento ativo");
  });
  it("identificam responsável e contato, sem inventar CNPJ, endereço ou certificação", () => {
    const all = flat(TERMS_TEXT) + flat(PRIVACY_TEXT);
    expect(all).toContain("Aurimar Espindola Nogueira");
    expect(all).toContain("mazinhoww@gmail.com");
    expect(all).not.toMatch(/CNPJ|CPF n[º°]|ISO ?27001|SOC ?2|certificad/i);
    expect(all).not.toMatch(/servidores? (est[aã]o|localizados?) (no|em) /i);
  });
  it("não afirmam revisão jurídica profissional nem aprovação por advogado", () => {
    const all = flat(TERMS_TEXT) + flat(PRIVACY_TEXT);
    expect(all).not.toMatch(/rascunho|revis[ãa]o jur[íi]dica|revisad[oa] por advogad|aprovad[oa] (por|pelo) (advogad|jur[íi]dic)/i);
  });
  it("não autorizam publicidade nem treinamento de IA com as fotos", () => {
    expect(flat(TERMS_TEXT)).toContain("não utilizará fotografias do evento em publicidade, divulgação comercial ou treinamento de modelos de inteligência artificial sem autorização específica e separada");
    expect(flat(PRIVACY_TEXT)).toContain("Não vendemos dados pessoais nem utilizamos fotografias dos eventos para publicidade ou treinamento de inteligência artificial sem autorização específica");
  });
  it("a Política fala em ciência, não em consentimento genérico", () => {
    expect(flat(PRIVACY_TEXT)).toContain("Aceitar os Termos ou declarar ciência desta Política não autoriza automaticamente publicidade, reconhecimento facial ou qualquer uso incompatível");
  });
  it("a Política descreve os avisos por WhatsApp: opt-in próprio, SAIR, exclusão do vínculo com o evento e número oculto do organizador", () => {
    const p = flat(PRIVACY_TEXT);
    expect(p).toContain("Número de telefone do WhatsApp");
    expect(p).toContain("enviando SAIR");
    expect(p).toContain("o vínculo do número com aquele evento é apagado");
    expect(p).toContain("O organizador do evento não vê o seu número");
    expect(p).toContain("não é um canal oficial da Meta");
    expect(flat(TERMS_TEXT)).toContain("seu número de WhatsApp (opcional)");
  });
});
