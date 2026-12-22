import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedRevelou } from "./FeedRevelou";

const movimento = (reduzido: boolean) => Object.defineProperty(window, "matchMedia", { value: () => ({ matches: reduzido, addEventListener() {}, removeEventListener() {} }), configurable: true });

describe("momento da revelação", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it("com movimento reduzido vai direto para as fotos, anuncia e avisa que a fase pode trocar", async () => {
    movimento(true);
    const onTurn = vi.fn();
    render(<FeedRevelou onTurn={onTurn} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    expect(onTurn).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status").textContent).toBe("As fotos foram reveladas");
    expect(screen.queryByTestId("revelacao-capa")).toBeNull();
  });
  it("se a animação travar, as fotos aparecem do mesmo jeito", async () => {
    movimento(false);
    const onTurn = vi.fn();
    const anima = vi.fn(() => ({ finished: new Promise(() => {}), cancel() {} }));
    Object.defineProperty(HTMLElement.prototype, "animate", { value: anima, configurable: true });
    render(<FeedRevelou onTurn={onTurn} />);
    expect(screen.getByTestId("revelacao-capa")).toBeInTheDocument();
    expect(onTurn).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(onTurn).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("revelacao-capa")).toBeNull();
    delete (HTMLElement.prototype as { animate?: unknown }).animate;
  });
  it("a capa sai antes do fim da animação: some da tela, leva o Pular junto e solta o toque", async () => {
    movimento(false);
    const onTurn = vi.fn();
    // tudo termina na hora, menos a foto do meio, que ainda está surgindo
    Object.defineProperty(HTMLElement.prototype, "animate", { configurable: true, value(this: HTMLElement) { return { finished: this.classList.contains("rv-print") ? new Promise(() => {}) : Promise.resolve(), cancel() {} }; } });
    try {
      render(<FeedRevelou onTurn={onTurn} />);
      const botao = screen.getByRole("button", { name: "Ver as fotos", hidden: true });
      expect(botao.closest("[inert]")).not.toBeNull();
      await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
      expect(screen.queryByTestId("revelacao-capa")).toBeNull();
      expect(screen.queryByRole("button", { name: "Pular" })).toBeNull();
      expect(botao.closest("[inert]")).toBeNull();
    } finally { delete (HTMLElement.prototype as { animate?: unknown }).animate; }
  });
  it("mascote de mesa vazia só quando a festa não teve foto; foto que ainda não chegou deixa a mesa livre", () => {
    movimento(true);
    const { container, rerender } = render(<FeedRevelou prints={[]} />);
    expect(container.querySelector("img")).toBeNull();
    rerender(<FeedRevelou prints={[]} vazia />);
    expect(container.querySelector("img")).not.toBeNull();
  });
  it("Pular leva às fotos sem esperar", () => {
    movimento(false);
    const onOpen = vi.fn();
    render(<FeedRevelou onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: "Pular" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
