import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { salesContactHref } from "@/lib/contact";
import { FAQ } from "./faq";
import { Landing } from "./Landing";
import { PRICING_FALLBACK } from "./pricing";

describe("Landing (seções de texto da home para o Google)", () => {
  it("como funciona, preços e dúvidas em h2; nenhum h1 (o h1 é o do topo)", () => {
    render(<Landing tiers={PRICING_FALLBACK} />);
    for (const h of ["Escolha quem vai à sua festa.", "Da mesa ao álbum.", "Quantos convidados vão à festa?", "Antes que perguntem.", "Marque a hora. A festa faz as fotos."])
      expect(screen.getByRole("heading", { level: 2, name: h })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.getByText(/As fotos do casamento, tiradas por quem estava lá\./)).toBeInTheDocument();
    for (const id of ["como", "oferta", "precos", "duvidas"]) expect(document.getElementById(id)).not.toBeNull(); // âncoras de links já publicados
  });
  it("faixas com preço no HTML, a de 150 escolhida, a grátis por perto e o WhatsApp acima de 300", () => {
    render(<Landing tiers={PRICING_FALLBACK} />);
    const precos = screen.getByRole("region", { name: "Quantos convidados vão à festa?" });
    for (const p of ["Grátis", "R$ 9,90", "R$ 29,90", "R$ 53,90"]) expect(within(precos).getAllByText(p).length).toBeGreaterThan(0);
    expect(within(precos).getByRole("button", { name: /Até 150 convidados/ })).toHaveAttribute("aria-pressed", "true");
    expect(within(precos).getByRole("link", { name: "Escolher até 150 convidados" })).toHaveAttribute("href", "/criar?plano=ate150");
    expect(screen.getByText(/Mais de 300 convidados\?/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Falar no WhatsApp/ })).toHaveAttribute("href", salesContactHref());
    // os links das outras faixas já estão no HTML, para quem lê a página sem JavaScript
    const hrefs = [...precos.querySelectorAll("a[data-cta]")].map((a) => a.getAttribute("href"));
    for (const h of ["/criar", "/criar?plano=ate150", "/criar?plano=ate300"]) expect(hrefs).toContain(h);
  });
  it("oferta de entrada: preço que vale no banco, prazo dito com clareza e link para a página da oferta", () => {
    render(<Landing tiers={PRICING_FALLBACK} />);
    const oferta = screen.getByRole("region", { name: "Festa de até 50 convidados? R$ 9,90 no Pix." });
    expect(within(oferta).getByText(/vale 30 minutos a partir do momento em que você abre/)).toBeInTheDocument();
    expect(within(oferta).getByRole("link", { name: "Ver a oferta de R$ 9,90" })).toHaveAttribute("href", "/oferta?utm_source=site&utm_medium=home&utm_campaign=oferta50");
  });
  it("'Usar esta' leva ao assistente com a embalagem escolhida; sem WebGL, as imagens também escolhem", () => {
    render(<Landing tiers={PRICING_FALLBACK} />);
    const turma = screen.getByTestId("turma");
    expect(within(turma).getAllByRole("button", { pressed: false })).toHaveLength(4);
    fireEvent.click(within(turma).getByRole("button", { name: "Noite" }));
    expect(within(turma).getByTestId("guia")).toHaveTextContent("Verde de garrafa.");
    expect(within(turma).getByRole("link", { name: "Usar esta" })).toHaveAttribute("href", "/criar?embalagem=noite");
    fireEvent.click(within(turma).getByRole("button", { name: "Próxima câmera" }));
    expect(within(turma).getByRole("link", { name: "Usar esta" })).toHaveAttribute("href", "/criar?embalagem=festa");
  });
  it("dúvidas visíveis e JSON-LD com FAQPage e as ofertas em reais", () => {
    const { container } = render(<Landing tiers={PRICING_FALLBACK} />);
    for (const f of FAQ) expect(screen.getByText(f.q)).toBeInTheDocument();
    const ld = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!);
    const faq = ld["@graph"].find((n: { "@type": string }) => n["@type"] === "FAQPage");
    expect(faq.mainEntity).toHaveLength(FAQ.length);
    expect(FAQ).toHaveLength(5);
    const product = ld["@graph"].find((n: { "@type": string }) => n["@type"] === "Product");
    expect(product.image).toMatch(/^https:.*\/og\/revela-turma\.jpg$/);
    const org = ld["@graph"].find((n: { "@type": string }) => n["@type"] === "Organization"), site = ld["@graph"].find((n: { "@type": string }) => n["@type"] === "WebSite");
    expect(site).toMatchObject({ name: "Revela", publisher: { "@id": org["@id"] } });
    expect(product.offers.map((o: { price: string; priceCurrency: string }) => [o.price, o.priceCurrency])).toEqual([["29.90", "BRL"], ["53.90", "BRL"]]);
  });
});
