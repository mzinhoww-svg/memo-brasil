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
  it("Pular leva às fotos sem esperar", () => {
    movimento(false);
    const onOpen = vi.fn();
    render(<FeedRevelou onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: "Pular" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
