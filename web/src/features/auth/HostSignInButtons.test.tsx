// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HostSignInButtons } from "./HostSignInButtons";

vi.mock("./use-host-sign-in", () => ({ useLoginWhatsappAvailable: () => true, useHostSignIn: () => ({ signIn: vi.fn(), whatsapp: true }) }));
vi.mock("@/features/app/provider", () => ({ useApp: () => ({ signInWithGoogle: vi.fn() }) }));

describe("entrada do anfitrião pelo WhatsApp", () => {
  it("usa o botão da marca WhatsApp, com o logo", () => {
    render(<HostSignInButtons next="/criar" />);
    const a = screen.getByRole("link", { name: "Entrar com WhatsApp" });
    expect(a.className).toContain("rv-btn--whatsapp");
    expect(a.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 24 24");
  });

  it("verde oficial com texto escuro e logo branco", () => {
    const tokens = readFileSync("src/styles/tokens.css", "utf8");
    expect(tokens).toMatch(/--wa-green: #25D366;/);
    const css = readFileSync("src/styles/revela2.css", "utf8");
    expect(css).toMatch(/\.rv-btn--whatsapp[^{]*\{ background: var\(--wa-green\); color: var\(--wa-texto\)/);
    expect(css).toMatch(/\.rv-btn--whatsapp svg \{[^}]*color: var\(--wa-logo\)/);
  });
});
