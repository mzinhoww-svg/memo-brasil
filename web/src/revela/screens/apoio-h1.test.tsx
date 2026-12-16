import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApoioAjuda } from "./ApoioAjuda";
import { ApoioOffline } from "./ApoioOffline";
import { ApoioTermos } from "./ApoioTermos";

/** A7: cada tela de apoio anuncia onde a pessoa está com um único h1. */
describe("telas de apoio têm h1", () => {
  it("Ajuda", () => { render(<ApoioAjuda />); expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1); expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ajuda"); });
  it("Termos e Privacidade", () => {
    const { unmount } = render(<ApoioTermos tab="terms" sections={[]} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Termos"); unmount();
    render(<ApoioTermos tab="privacy" sections={[]} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Privacidade");
  });
  it("Sem sinal", () => { render(<ApoioOffline title="Revela" />); expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Revela"); });
});
