import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { nextDoAssistente, safeNextPath } from "@/features/auth/safe-next";

const google = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/criar" }));
vi.mock("@/features/app/provider", () => ({ useApp: () => ({ repos: {}, user: undefined, signIn: vi.fn(), signInWithGoogle: google, signOut: vi.fn(), now: () => 1800000000000, ready: true, backend: "supabase", canCreate: false }) }));
import { CreateWizard } from "./wizard";

afterEach(() => window.history.replaceState(null, "", "/"));

it("sem sessão, o login leva de volta ao assistente com a embalagem e o plano escolhidos, e nada mais", async () => {
  window.history.replaceState(null, "", "/criar?embalagem=noite&plano=ate150&x=1");
  render(<CreateWizard />);
  fireEvent.click(await screen.findByRole("button", { name: /Google/ }));
  expect(google).toHaveBeenCalledWith("/criar?embalagem=noite&plano=ate150");
});

it("valor estranho não entra no destino, e o destino passa pela barreira de sempre", () => {
  expect(nextDoAssistente("?embalagem=//evil.com&plano=ate150")).toBe("/criar?plano=ate150");
  expect(nextDoAssistente("?embalagem=%5Cevil&next=https://evil.com")).toBe("/criar");
  const next = nextDoAssistente("?embalagem=noite&plano=ate150");
  expect(safeNextPath(next)).toBe(next);
});
