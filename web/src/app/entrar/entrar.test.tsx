import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
vi.mock("@/features/app/provider", () => ({ useApp: () => ({ ready: true, backend: "local", repos: {}, now: () => 0, ensureSession: vi.fn() }) }));
const { default: Entrar } = await import("./page");
const campo = () => screen.getByLabelText("Código do convite").parentElement!;

afterEach(() => { window.location.hash = ""; });

describe("/entrar", () => {
  it("destaca o campo só quando chega por #codigo", () => {
    render(<Entrar />);
    expect(campo()).not.toHaveClass("otp--destaque");
    act(() => { window.location.hash = "#codigo"; window.dispatchEvent(new HashChangeEvent("hashchange")); });
    expect(campo()).toHaveClass("otp--destaque");
    expect(campo()).toHaveAttribute("id", "codigo");
  });
});
