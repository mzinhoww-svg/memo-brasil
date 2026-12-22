import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { salesContactHref } from "@/lib/contact";
import { PRICING_FALLBACK, tiersFromPlans } from "../pricing";
import { convidadosEm, faixaDe, montarFaixas, posicaoDe } from "./faixas";
import { Planos } from "./Planos";

const faixas = montarFaixas(PRICING_FALLBACK);
const cartao = (id: string) => screen.getByTestId(`cartao-${id}`);

describe("preços pelo número de convidados", () => {
  it("cada faixa sai do catálogo recebido, com o preço e o link dela", () => {
    const outro = tiersFromPlans([
      { code: "gratis", name: "", maxGuests: 12, maxShots: 10, priceCents: 0, isFree: true, features: [] },
      { code: "ate200", name: "", maxGuests: 200, maxShots: 36, priceCents: 4100, isFree: false, features: [], highlighted: true },
    ]);
    render(<Planos tiers={outro} />);
    expect(screen.getByTestId("faixa-gratis")).toHaveTextContent("Até 12 convidadosGrátis");
    expect(screen.getByTestId("faixa-ate200")).toHaveTextContent("Até 200 convidadosR$ 41");
    expect(screen.queryByText("R$ 29,90")).toBeNull();
    // 80% do plano em destaque
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "160 convidados");
    expect(within(cartao("ate200")).getByRole("link", { name: "Escolher até 200 convidados" })).toHaveAttribute("href", "/criar?plano=ate200");
  });
  it("escolher a faixa troca o cartão: grátis, oferta com os UTMs, plano e contato de vendas", () => {
    render(<Planos tiers={PRICING_FALLBACK} />);
    const casos: [string, string, string][] = [
      ["gratis", "Criar evento grátis", "/criar"],
      ["ate50", "Ver a oferta de R$ 9,90", "/oferta?utm_source=site&utm_medium=home&utm_campaign=oferta50"],
      ["ate150", "Escolher até 150 convidados", "/criar?plano=ate150"],
      ["ate300", "Escolher até 300 convidados", "/criar?plano=ate300"],
      ["sob-medida", "Falar no WhatsApp", salesContactHref()],
    ];
    for (const [id, nome, href] of casos) {
      fireEvent.click(screen.getByTestId(`faixa-${id}`));
      expect(screen.getByTestId(`faixa-${id}`)).toHaveAttribute("aria-pressed", "true");
      expect(within(cartao(id)).getByRole("link", { name: nome })).toHaveAttribute("href", href);
      expect(document.querySelectorAll("[data-testid^=cartao-]:not([inert])")).toHaveLength(1);
    }
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "mais de 300 convidados");
  });
  it("a régua escolhe a faixa certa nos limites", () => {
    const id = (gente: number | null) => faixas[faixaDe(faixas, gente)].id;
    expect([2, 10, 11, 50, 51, 150, 151, 300, null].map(id)).toEqual(["gratis", "gratis", "ate50", "ate50", "ate150", "ate150", "ate300", "ate300", "sob-medida"]);
    for (const n of [10, 50, 150, 300]) expect(convidadosEm(faixas, posicaoDe(faixas, n))).toBe(n);
    expect(convidadosEm(faixas, 0)).toBe(2);
    expect(convidadosEm(faixas, 100)).toBeNull();
  });
  it("plano sem limite no catálogo dispensa o 'sob medida'", () => {
    const livre = montarFaixas(tiersFromPlans([{ code: "livre", name: "", maxGuests: null, maxShots: 36, priceCents: 9900, isFree: false, features: [] }]));
    expect(livre.map((f) => f.id)).toEqual(["ate50", "livre"]);
  });
  it("o contato de vendas aparece sempre, mesmo com plano sem limite ou catálogo vazio", () => {
    for (const planos of [tiersFromPlans([{ code: "livre", name: "", maxGuests: null, maxShots: 36, priceCents: 9900, isFree: false, features: [] }]), []]) {
      const { unmount, container } = render(<Planos tiers={planos} />);
      const venda = container.querySelector(".nv-extras a[target=_blank]");
      expect(venda).toHaveTextContent("Falar no WhatsApp");
      expect(venda).toHaveAttribute("href", salesContactHref());
      expect(container.textContent).not.toMatch(/Infinity|Mais de 0/);
      unmount();
    }
  });
});
