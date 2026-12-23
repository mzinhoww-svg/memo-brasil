import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const api = vi.hoisted(() => ({ open: vi.fn(), mark: vi.fn(), replace: vi.fn() }));
vi.mock("./upsell", () => ({ openUpsell: api.open, markUpsell: api.mark }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: api.replace }) }));
import { PopupLimite } from "./PopupLimite";

let evento = "", n = 0;
const abrir = (quando = true) => render(<PopupLimite eventId={evento} quando={quando} timezone="America/Cuiaba" cameraStyle="festa" category="festa" />);
const passos = () => api.mark.mock.calls.map(([, tipo, passo]) => `${tipo}:${passo}`);

beforeEach(() => {
  vi.clearAllMocks();
  evento = `evento-${++n}`;
  api.open.mockResolvedValue({
    kind: "limite", current: { maxGuests: 10, maxShots: 10 }, laterCents: 2000, gift: false, expiresAt: "2026-12-26T00:00:00Z",
    from: { code: "ate50", amountCents: 990, maxGuests: 50, maxShots: 36 }, to: { code: "ate150", amountCents: 2392, listCents: 2990, maxGuests: 150, maxShots: 36 },
  });
});

describe("popup do painel cheio", () => {
  it.each([
    [/Quero 150 por R\$\s23,92/, "ate150", "limite:aceitou"],
    [/Quero 50 por R\$\s9,90/, "ate50", "limite:ficou"],
  ])("%s abre o pagamento do plano no lugar da entrada da folha, e trava", async (botao, plano, passo) => {
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: botao }));
    expect(api.replace.mock.calls).toEqual([[`/painel/${evento}/checkout-validapay?plano=${plano}&de=presente`]]);
    expect(passos()).toEqual(["limite:visto", passo]);
    expect(screen.getByRole("button", { name: "Abrindo pagamento…" })).toBeDisabled();
  });

  it.each<[string, () => void]>([
    ["X", () => fireEvent.click(screen.getByRole("button", { name: "Fechar" }))],
    ["Esc", () => fireEvent.keyDown(document, { key: "Escape" })],
  ])("%s só fecha", async (_nome, fechar) => {
    abrir();
    expect(await screen.findByRole("dialog", { name: "Abra espaço para mais 140 convidados" })).toBeInTheDocument();
    fechar();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.replace).not.toHaveBeenCalled();
    expect(passos()).toEqual(["limite:visto", "limite:ficou"]);
  });

  it("com lugar sobrando nem pergunta", () => {
    abrir(false);
    expect(api.open).not.toHaveBeenCalled();
  });

  it("encheu com o painel já em uso: não interrompe; já aberto, continua na tela", async () => {
    const tela = (quando: boolean) => <PopupLimite eventId={evento} quando={quando} timezone="America/Cuiaba" cameraStyle="festa" category="festa" />;
    vi.useFakeTimers();
    try {
      const { rerender, unmount } = render(tela(false));
      act(() => { vi.advanceTimersByTime(8_000); });
      rerender(tela(true));
      expect(api.open).not.toHaveBeenCalled();
      unmount();
      render(tela(true));
      await act(async () => { await Promise.resolve(); });
      act(() => { vi.advanceTimersByTime(8_000); });
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    } finally { vi.useRealTimers(); }
  });
});
