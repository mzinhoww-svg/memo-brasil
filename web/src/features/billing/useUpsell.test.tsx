import { act, fireEvent, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const api = vi.hoisted(() => ({ open: vi.fn(), mark: vi.fn() }));
vi.mock("./upsell", () => ({ openUpsell: api.open, markUpsell: api.mark }));
import { useUpsell } from "./useUpsell";

const OFERTA = { kind: "antes_de_pagar" };
let responder: (v: unknown) => void;
let n = 0;
/** Cada teste usa outro evento: o que já apareceu fica lembrado durante a visita. */
let evento = "";
const abrir = (when = true, wrapper?: typeof StrictMode) => renderHook(({ when }) => useUpsell(evento, "antes_de_pagar", when), { initialProps: { when }, wrapper });
const chega = (v: unknown = OFERTA) => act(async () => { responder(v); });
const passos = () => api.mark.mock.calls.map(([, , passo]) => passo);

beforeEach(() => {
  vi.useFakeTimers(); vi.clearAllMocks();
  evento = `evento-${++n}`;
  api.open.mockImplementation(() => new Promise((r) => { responder = r; }));
});
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ""; });

describe("useUpsell", () => {
  it("mostra e marca visto uma vez, também com StrictMode e novas pinturas", async () => {
    const { result, rerender } = abrir(true, StrictMode);
    rerender({ when: true });
    await chega();
    rerender({ when: true });
    expect(result.current.offer).toBe(OFERTA);
    expect(api.open).toHaveBeenCalledTimes(1);
    expect(api.mark.mock.calls).toEqual([[evento, "antes_de_pagar", "visto"]]);
  });

  it.each<[string, (r: ReturnType<typeof abrir>) => void]>([
    ["tocou na tela", () => { fireEvent.pointerDown(document.body); }],
    ["usou o teclado", () => { fireEvent.keyDown(document.body, { key: "Tab" }); }],
    ["passaram 2 s", () => { act(() => { vi.advanceTimersByTime(2_000); }); }],
    ["há outra folha aberta", () => { document.body.innerHTML = '<div role="dialog" aria-modal="true"></div>'; }],
    ["a condição deixou de valer, mesmo que volte", ({ rerender }) => { rerender({ when: false }); rerender({ when: true }); }],
    ["saiu da tela", ({ unmount }) => unmount()],
  ])("%s: a resposta que chega depois é descartada e nada é marcado", async (_nome, antes) => {
    const r = abrir();
    antes(r);
    await chega();
    expect(r.result.current.offer).toBeNull();
    expect(api.open).toHaveBeenCalledTimes(1);
    expect(api.mark).not.toHaveBeenCalled();
  });

  it("até 2 s ainda mostra; sem oferta ou sem a condição, nada", async () => {
    const a = abrir();
    act(() => { vi.advanceTimersByTime(1_999); });
    await chega();
    expect(a.result.current.offer).toBe(OFERTA);
    evento = `evento-${++n}`; api.mark.mockClear();
    const b = abrir();
    await chega(null);
    expect(b.result.current.offer).toBeNull();
    expect(api.mark).not.toHaveBeenCalled();
    api.open.mockClear();
    abrir(false);
    expect(api.open).not.toHaveBeenCalled();
  });

  it("quem mexeu antes de ver ainda pode ver em outra visita à tela; quem viu, não", async () => {
    const a = abrir();
    fireEvent.pointerDown(document.body); a.unmount();
    const b = abrir();
    await chega();
    expect(b.result.current.offer).toBe(OFERTA);
    b.unmount(); api.open.mockClear();
    abrir();
    expect(api.open).not.toHaveBeenCalled();
  });

  it("quem viu o popup do painel não vê o do pagamento em seguida", async () => {
    const painel = renderHook(() => useUpsell(evento, "limite", true));
    await chega();
    expect(painel.result.current.offer).toBe(OFERTA);
    painel.unmount(); api.open.mockClear();
    renderHook(() => useUpsell(evento, "antes_de_pagar", true));
    expect(api.open).not.toHaveBeenCalled();
  });

  it("ficar fecha e marca uma vez", async () => {
    const { result } = abrir();
    await chega();
    act(() => { result.current.stay(); result.current.stay(); });
    expect(result.current.offer).toBeNull();
    expect(passos()).toEqual(["visto", "ficou"]);
  });

  it("ir para o plano marca antes de navegar, trava e, sem a tela mudar em 8 s, libera com aviso; a primeira escolha vale", async () => {
    const { result } = abrir();
    await chega();
    const navegar = vi.fn(() => expect(passos()).toEqual(["visto", "aceitou"]));
    act(() => result.current.go("aceitou", navegar));
    expect(navegar).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ busy: true, offer: OFERTA });
    act(() => { vi.advanceTimersByTime(8_000); });
    expect(result.current).toMatchObject({ busy: false, error: "Não deu para abrir. Tente de novo.", offer: OFERTA });
    act(() => result.current.go("aceitou", navegar));
    expect(result.current).toMatchObject({ busy: true, error: undefined });
    act(() => { vi.advanceTimersByTime(8_000); });
    act(() => result.current.stay());
    expect(passos()).toEqual(["visto", "aceitou"]);
  });
});
