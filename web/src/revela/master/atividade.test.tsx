// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
import { AtividadeCartao } from "./atividade";

const serie = (n: number) => [{ label: "Fotos", total: String(n), bars: Array.from({ length: n }, (_, i) => ({ pct: 10 + i })) }];
const rows = [{ key: "a", cells: ["ter, 10 nov", "1", "90", "2.710", "4"] as [string, string, string, string, string] }];
const cartao = (days: 7 | 30) => <AtividadeCartao days={days} mode="barras" live series={serie(days)} rows={rows} />;
const link = (name: string) => screen.getByRole("link", { name });

describe("Atividade por dia", () => {
  beforeEach(() => { replace.mockReset(); window.history.replaceState(null, "", "/master"); });
  afterEach(cleanup);
  it("trocar o período não recarrega a página, e tocar no que já está marcado não faz nada", async () => {
    render(cartao(30));
    fireEvent.click(link("30 dias"));
    expect(replace).not.toHaveBeenCalled();
    await act(async () => { expect(fireEvent.click(link("7 dias"))).toBe(false); });
    expect(replace).toHaveBeenCalledWith("/master?dias=7", { scroll: false });
  });
  it("a barra de hoje é a mesma nos dois períodos, para poder crescer até o valor novo", () => {
    const { container, rerender } = render(cartao(7));
    const hoje = [...container.querySelectorAll(".bars i")].at(-1);
    rerender(cartao(30));
    expect(container.querySelectorAll(".bars i")).toHaveLength(30);
    expect([...container.querySelectorAll(".bars i")].at(-1)).toBe(hoje);
  });
  it("barras e tabela trocam sem perguntar ao servidor, e o período escolhido depois respeita a vista", async () => {
    render(cartao(30));
    fireEvent.click(link("Tabela"));
    expect(screen.getByText("ter, 10 nov")).toBeTruthy();
    expect(link("Tabela").getAttribute("aria-current")).toBe("true");
    expect(location.search).toBe("?dias=30&vista=tabela");
    expect(replace).not.toHaveBeenCalled();
    expect(link("7 dias").getAttribute("href")).toBe("/master?dias=7&vista=tabela");
  });
  it("Ctrl ou Cmd no link abre outra aba, como em qualquer link", () => {
    render(cartao(30));
    document.addEventListener("click", (e) => { expect(e.defaultPrevented).toBe(false); e.preventDefault(); }, { once: true });
    fireEvent.click(link("7 dias"), { ctrlKey: true });
    expect(replace).not.toHaveBeenCalled();
  });
});
