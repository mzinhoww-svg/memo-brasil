// @vitest-environment jsdom
/* Tema do console (Estilo Mongarde): claro por padrão; o botão sol/lua liga o escuro, guarda a escolha e o script de boot a reaplica. */
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MASTER_BOOT_SCRIPT, THEME_ATTR, THEME_BOOT_SCRIPT, THEME_KEY } from "./master-menu";
import { ThemeToggle } from "./master-shell";

afterEach(() => { cleanup(); document.documentElement.removeAttribute(THEME_ATTR); localStorage.clear(); });

describe("tema do Master", () => {
  it("começa no claro e alterna para o escuro e de volta", () => {
    const { getByRole } = render(<ThemeToggle />);
    const btn = getByRole("button", { name: "Tema escuro" });
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(document.documentElement.hasAttribute(THEME_ATTR)).toBe(false);
    act(() => { fireEvent.click(btn); });
    expect(document.documentElement.getAttribute(THEME_ATTR)).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    act(() => { fireEvent.click(btn); });
    expect(document.documentElement.hasAttribute(THEME_ATTR)).toBe(false);
    expect(localStorage.getItem(THEME_KEY)).toBe("light");
  });

  it("o script de boot reaplica o escuro escolhido e não faz nada sem escolha", () => {
    new Function(THEME_BOOT_SCRIPT)();
    expect(document.documentElement.hasAttribute(THEME_ATTR)).toBe(false);
    localStorage.setItem(THEME_KEY, "dark");
    new Function(THEME_BOOT_SCRIPT)();
    expect(document.documentElement.getAttribute(THEME_ATTR)).toBe("dark");
    expect(MASTER_BOOT_SCRIPT).toContain(THEME_BOOT_SCRIPT);
  });
});
