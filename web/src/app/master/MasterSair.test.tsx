// @vitest-environment jsdom
/* Sair da conta no Master: o botão chama signOut e recarrega /master (que volta a mostrar a entrada). */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const signOut = vi.fn(async () => undefined);
vi.mock("@/features/app/provider", () => ({ useApp: () => ({ signOut }) }));
const router = { replace: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

import { MasterSair } from "./MasterSair";

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("MasterSair", () => {
  it("sai da conta e volta para a entrada do Master", async () => {
    render(<MasterSair />);
    fireEvent.click(screen.getByRole("button", { name: "Sair da conta" }));
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(router.replace).toHaveBeenCalledWith("/master");
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});

describe("MasterSair linha", () => {
  it("na tela sem papel, a linha também sai da conta", async () => {
    render(<MasterSair linha />);
    fireEvent.click(screen.getByRole("button", { name: /Sair e entrar com outra conta/ }));
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
