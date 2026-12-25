import { fireEvent, render, screen, within } from "@testing-library/react";
import { apagarNome, lerNome } from "@/features/events/nome-do-site";
import { describe, expect, it } from "vitest";
import { salesContactHref } from "@/lib/contact";
import { FAQ } from "./faq";
import { Landing, landingJsonLd } from "./Landing";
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
    fireEvent.click(within(precos).getByRole("button", { name: /Mais de 300/ }));
    expect(within(precos).getByRole("link", { name: /Falar no WhatsApp/ })).toHaveAttribute("href", salesContactHref());
    // os links das outras faixas já estão no HTML, para quem lê a página sem JavaScript
    const hrefs = [...precos.querySelectorAll("a[data-cta]")].map((a) => a.getAttribute("href"));
    for (const h of ["/criar", "/criar?plano=ate50", "/criar?plano=ate150", "/criar?plano=ate300"]) expect(hrefs).toContain(h);
  });
  it("o grátis se destaca nos preços e no fim da página, com o número do catálogo", () => {
    const { unmount } = render(<Landing tiers={PRICING_FALLBACK} />);
    expect(screen.getByText("Até 10 convidados é grátis.")).toBeInTheDocument();
    expect(screen.getByTestId("selo-gratis")).toHaveTextContent("Grátis até 10 convidados Sem cartão para criar.");
    expect(screen.getByTestId("cartao-gratis").textContent).not.toMatch(/Pix/);
    unmount();
    render(<Landing tiers={PRICING_FALLBACK.filter((t) => t.priceCents > 0)} />);
    expect(screen.queryByTestId("selo-gratis")).toBeNull();
    expect(screen.queryByText(/é grátis/)).toBeNull();
  });
  it("até 50 convidados é um plano como os outros: R$ 9,90, sem prazo", () => {
    render(<Landing tiers={PRICING_FALLBACK} />);
    fireEvent.click(screen.getByTestId("faixa-ate50"));
    const cartao = screen.getByTestId("cartao-ate50");
    expect(cartao).toHaveTextContent("R$ 9,90");
    expect(cartao.textContent).not.toMatch(/minutos|oferta/i);
    expect(within(cartao).getByRole("link", { name: "Escolher até 50 convidados" })).toHaveAttribute("href", "/criar?plano=ate50");
  });
  it("escolher a câmera troca a imagem e o link do assistente; o nome digitado aparece na placa", () => {
    render(<Landing tiers={PRICING_FALLBACK} />);
    const turma = screen.getByTestId("turma"), usar = within(turma).getByRole("link", { name: "Usar esta câmera" });
    expect(within(turma).getAllByRole("button", { pressed: true })).toHaveLength(1);
    expect(usar).toHaveAttribute("href", "/criar?embalagem=casamento");
    fireEvent.click(within(turma).getByRole("button", { name: "Noite" }));
    expect(usar).toHaveAttribute("href", "/criar?embalagem=noite");
    expect(within(turma).getByRole("img", { name: "Câmera Noite" })).toBeInTheDocument();
    fireEvent.change(within(turma).getByRole("textbox", { name: "Nome da festa" }), { target: { value: "Bia faz 30" } });
    expect(within(turma).getByText("Bia faz 30")).toBeInTheDocument();
  });
  it("o nome digitado vai para a criação sem entrar no endereço; o exemplo nunca vai", () => {
    render(<Landing tiers={PRICING_FALLBACK} />);
    const turma = screen.getByTestId("turma"), usar = within(turma).getByRole("link", { name: "Usar esta câmera" });
    usar.addEventListener("click", (e) => e.preventDefault());
    expect(within(turma).getByText("Ana & Leo")).toBeInTheDocument();
    fireEvent.click(usar);
    expect(lerNome()).toBe("");
    fireEvent.change(within(turma).getByRole("textbox", { name: "Nome da festa" }), { target: { value: " Bia faz 30 " } });
    fireEvent.click(usar);
    expect(lerNome()).toBe("Bia faz 30");
    expect(usar).toHaveAttribute("href", "/criar?embalagem=casamento");
    apagarNome();
  });
  it("dúvidas visíveis e JSON-LD com FAQPage e as ofertas em reais", () => {
    render(<Landing tiers={PRICING_FALLBACK} />);
    for (const f of FAQ) expect(screen.getByText(f.q)).toBeInTheDocument();
    const ld = JSON.parse(JSON.stringify(landingJsonLd(PRICING_FALLBACK)));
    const faq = ld["@graph"].find((n: { "@type": string }) => n["@type"] === "FAQPage");
    expect(faq.mainEntity).toHaveLength(FAQ.length);
    expect(FAQ).toHaveLength(5);
    const product = ld["@graph"].find((n: { "@type": string }) => n["@type"] === "Product");
    expect(product.image).toMatch(/^https:.*\/og\/revela-turma\.jpg$/);
    const org = ld["@graph"].find((n: { "@type": string }) => n["@type"] === "Organization"), site = ld["@graph"].find((n: { "@type": string }) => n["@type"] === "WebSite");
    expect(site).toMatchObject({ name: "Revela", publisher: { "@id": org["@id"] } });
    expect(product.offers.map((o: { price: string; priceCurrency: string }) => [o.price, o.priceCurrency])).toEqual([["9.90", "BRL"], ["29.90", "BRL"], ["53.90", "BRL"]]);
  });
});
