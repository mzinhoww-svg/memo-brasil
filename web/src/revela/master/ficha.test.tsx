// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const r = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => r }));
import { FichaCarregando, LinkFicha, VoltarLista } from "./ficha";

const LISTA = "/master/eventos?f=rolando&p=2", FICHA = "/master/eventos/e1";
const ir = (url: string) => window.history.replaceState(null, "", url);
const navegacao = (anterior?: string) => Object.assign(window, { navigation: anterior && { currentEntry: { index: 1 }, entries: () => [{ index: 0, url: anterior }, { index: 1, url: location.href }] } });
const abrir = (init?: MouseEventInit) => {
  ir(LISTA);
  render(<LinkFicha href={FICHA} titulo="Ana & Leo" />);
  document.addEventListener("click", (e) => e.preventDefault(), { once: true });
  fireEvent.click(screen.getByRole("link", { name: "Ana & Leo" }), init);
  cleanup();
  ir(FICHA);
};
const voltar = () => { render(<VoltarLista href="/master/eventos">Voltar</VoltarLista>); fireEvent.click(screen.getByRole("link", { name: "Voltar" })); cleanup(); };

describe("da tabela à ficha e de volta", () => {
  beforeEach(() => { Object.values(r).forEach((f) => f.mockReset()); window.scrollTo = vi.fn(); });
  afterEach(() => { cleanup(); navegacao(); });
  it("a ficha carrega já com o nome tocado no título", () => {
    abrir();
    render(<FichaCarregando area="Eventos" cols={3} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Ana & Leo");
  });
  it("voltar mantém o filtro e devolve a posição e o foco à linha, uma vez só", () => {
    Object.assign(window, { scrollY: 640 });
    abrir();
    Object.assign(window, { scrollY: 0 });
    voltar();
    expect(r.push).toHaveBeenCalledWith(LISTA, { scroll: false });
    render(<LinkFicha href={FICHA} titulo="Ana & Leo" />);
    expect(window.scrollTo).toHaveBeenCalledWith(0, 640);
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Ana & Leo" }));
    cleanup();
    render(<LinkFicha href={FICHA} titulo="Ana & Leo" />);
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
  });
  it("com a lista logo atrás no histórico, volta por ele (a lista não recarrega)", () => {
    navegacao(`${location.origin}${LISTA}`);
    abrir();
    voltar();
    expect(r.back).toHaveBeenCalledOnce();
    expect(r.push).not.toHaveBeenCalled();
  });
  it("vindo de outra tela, o link segue para a lista inteira", () => {
    ir("/master/eventos/outro");
    navegacao(`${location.origin}/master/pessoas`);
    voltar();
    expect(r.back).not.toHaveBeenCalled();
    expect(r.push).not.toHaveBeenCalledWith(LISTA, expect.anything());
  });
});
