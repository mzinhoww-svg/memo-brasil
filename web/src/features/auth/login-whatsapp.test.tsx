import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnfitriaoEntrar } from "@/revela/screens/AnfitriaoEntrar";
import { maskBrPhone, normalizeBrPhone, parseWaLink } from "./login-whatsapp";

describe("telefone", () => {
  it("máscara enquanto digita e ao colar com +55", () => {
    expect(maskBrPhone("65")).toBe("(65");
    expect(maskBrPhone("659999")).toBe("(65) 9999");
    expect(maskBrPhone("65999991111")).toBe("(65) 99999-1111");
    expect(maskBrPhone("+55 65 99999-1111")).toBe("(65) 99999-1111");
    expect(maskBrPhone("6533331111")).toBe("(65) 3333-1111");
  });
  it("normaliza igual ao servidor", () => {
    expect(normalizeBrPhone("(65) 99999-1111")).toBe("5565999991111");
    expect(normalizeBrPhone("(65) 9999")).toBeNull();
  });
  it("lê número e texto do wa.me para quem copia à mão", () => {
    expect(parseWaLink("https://wa.me/5565000000000?text=Quero%20entrar%20REV-7K4Q")).toEqual({ number: "5565000000000", text: "Quero entrar REV-7K4Q" });
    expect(parseWaLink("nada")).toBeNull();
  });
});

describe("AnfitriaoEntrar", () => {
  it("WhatsApp primeiro, Google embaixo; ofertas nunca pré-marcadas", () => {
    render(<AnfitriaoEntrar view={{ step: "numero", phone: "", marketing: false }} />);
    const wa = screen.getByRole("button", { name: /continuar no whatsapp/i });
    const google = screen.getByRole("button", { name: /entrar com o google/i });
    expect(wa.compareDocumentPosition(google) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });
  it("desligado: só o Google, como antes", () => {
    render(<AnfitriaoEntrar whatsapp={false} view={{ step: "numero", phone: "", marketing: false }} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("button", { name: /entrar com o google/i })).toBeInTheDocument();
  });
  it("esperando: link do WhatsApp, estado visível e saída para copiar à mão", () => {
    render(<AnfitriaoEntrar view={{ step: "esperando", phone: "(65) 99999-1111", waLink: "https://wa.me/5565000000000?text=x", manual: { number: "5565000000000", text: "x" }, showManual: true }} />);
    expect(screen.getByRole("link", { name: /abrir o whatsapp/i })).toHaveAttribute("href", "https://wa.me/5565000000000?text=x");
    expect(screen.getByText(/esperando sua mensagem/i)).toBeInTheDocument();
    expect(screen.getByText("+5565000000000")).toBeInTheDocument();
  });
  it("mensagem de outro número explica e oferece gerar outra", () => {
    render(<AnfitriaoEntrar view={{ step: "esperando", phone: "(65) 99999-1111", waLink: "https://wa.me/1?text=x", problem: "outro_numero" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/outro whatsapp/i);
    expect(screen.getByRole("button", { name: /gerar mensagem nova/i })).toBeInTheDocument();
  });
});
