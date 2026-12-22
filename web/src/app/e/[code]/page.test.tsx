import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventPreview } from "@/repositories/types";

const NOW = 1_800_000_000_000;
const m = vi.hoisted(() => ({ preview: {} as unknown }));
vi.mock("next/navigation", () => ({ useParams: () => ({ code: "AB23CD45" }), useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/features/app/provider", () => ({ useApp: () => ({ ready: true, user: undefined, repos: {}, now: () => 1_800_000_000_000, known: [], signIn: vi.fn(), switchTo: vi.fn(), canSwitchIdentity: false, backend: "local", ensureSession: async () => undefined }) }));
vi.mock("@/features/app/hooks", async (orig) => ({ ...(await orig<typeof import("@/features/app/hooks")>()), useEventData: () => ({ loading: false, event: undefined, preview: m.preview, participants: [], photos: [], reactions: [], access: "convite", refresh: async () => undefined }) }));
import Convite from "./page";

const previa = (p: Partial<EventPreview>) => ({
  id: "e1", code: "AB23CD45", title: "Ana & Leo", category: "casamento", hostName: "Emy", startAt: NOW - 3_600_000, durationHours: 6, status: "ativo", full: false,
  cameraStyle: "original", everyoneSeesAll: true, revealStatus: "pendente", revealAt: NOW + 3_600_000, capacity: 50, shotsPerPerson: 24, ...p,
});
const fase = (c: HTMLElement) => c.querySelector("[data-fase]")?.getAttribute("data-fase");

describe("convite de quem ainda não entrou (só a prévia)", () => {
  beforeEach(() => { m.preview = previa({}); });
  it("antes da hora: guardada, e ninguém vê antes da revelação", () => {
    const { container } = render(<Convite />);
    expect(fase(container)).toBe("guardada");
    expect(screen.getByText(/Ninguém vê as fotos antes da revelação/)).toBeInTheDocument();
  });
  it("o anfitrião revelou antes da hora: já abre na cor da revelação", () => {
    m.preview = previa({ revealStatus: "revelada" });
    const { container } = render(<Convite />);
    expect(fase(container)).toBe("revelada");
    expect(screen.queryByText(/antes da revelação/)).toBeNull();
  });
  it.each([[true, "Suas fotos aparecem na hora para todos."], [false, "Suas fotos aparecem na hora, só para você e o anfitrião."]])("sem revelação (todos veem: %s) diz quem vê as fotos", (everyoneSeesAll, texto) => {
    m.preview = previa({ revealStatus: "desativada", revealAt: null, everyoneSeesAll });
    const { container } = render(<Convite />);
    expect(fase(container)).toBe("revelada");
    expect(container.textContent).toContain(texto);
  });
});
