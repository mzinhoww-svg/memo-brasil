import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GuestProvider, type GuestCtx } from "@/features/events/guest-context";
import { HostBar } from "@/features/feed/HostBar";
import { GuestTabs } from "./GuestTabs";
import { ConvidadoVoce } from "./screens/ConvidadoVoce";

const HOUR = 3_600_000;
const ctx = (isHost: boolean, ended = false) => ({ event: { id: "ev1", code: "ABC123", startAt: 0, durationHours: 6 }, now: ended ? 7 * HOUR : HOUR, isHost, viewer: { id: "u", host: isHost } }) as unknown as GuestCtx;
const wrap = (isHost: boolean, ui: React.ReactNode, ended = false) => render(<GuestProvider value={ctx(isHost, ended)}>{ui}</GuestProvider>);
const tabNames = () => screen.getAllByRole("link").map((a) => a.getAttribute("aria-label") ?? a.textContent);

describe("anfitrião dentro da área do convidado", () => {
  it("o convidado vê só Feed, Minhas e Você", () => {
    wrap(false, <GuestTabs code="ABC123" current="feed" />, true);
    expect(tabNames()).toEqual(["Festa", "Fotos", "Você"]);
  });
  it("evento rolando: botão central de câmera com duas abas de cada lado", () => {
    wrap(false, <GuestTabs code="ABC123" current="feed" />);
    expect(tabNames()).toEqual(["Festa", "Fotos", "Abrir câmera", "Agenda", "Você"]);
    expect(screen.getByRole("link", { name: "Agenda" }).getAttribute("href")).toBe("/e/ABC123/programacao");
    expect(screen.getByRole("link", { name: "Abrir câmera" }).getAttribute("href")).toBe("/e/ABC123/postar");
  });
  it("evento encerrado: a barra volta ao desenho normal, sem o botão de câmera", () => {
    wrap(false, <GuestTabs code="ABC123" current="feed" />, true);
    expect(screen.queryByRole("link", { name: "Abrir câmera" })).not.toBeInTheDocument();
  });
  it("o anfitrião ganha a aba Painel, que leva ao painel do evento", () => {
    wrap(true, <GuestTabs code="ABC123" current="feed" />);
    const painel = screen.getByRole("link", { name: "Painel do evento" });
    expect(painel.getAttribute("href")).toBe("/painel/ev1");
  });
  it("anfitrião com o evento rolando: Você e Painel do lado direito do botão", () => {
    wrap(true, <GuestTabs code="ABC123" current="feed" />);
    expect(tabNames()).toEqual(["Festa", "Fotos", "Abrir câmera", "Você", "Painel do evento"]);
  });
  it("fora do layout do convidado (telas de desenho) não quebra e não mostra Painel", () => {
    render(<GuestTabs current="voce" />);
    expect(screen.queryByText("Painel")).toBeNull();
  });
  it("faixa do Feed: só para o anfitrião, com o caminho de volta", () => {
    const a = wrap(false, <HostBar />);
    expect(a.container.textContent).toBe("");
    a.unmount();
    wrap(true, <HostBar />);
    expect(screen.getByRole("link", { name: "Voltar ao painel" }).getAttribute("href")).toBe("/painel/ev1");
  });
  it("Você: o anfitrião vê 'Voltar ao painel do evento' e 'Meus eventos'; o convidado não", () => {
    const a = wrap(false, <ConvidadoVoce code="ABC123" />);
    expect(screen.queryByTestId("voce-painel")).toBeNull();
    a.unmount();
    wrap(true, <ConvidadoVoce code="ABC123" />);
    expect(screen.getByTestId("voce-painel").getAttribute("href")).toBe("/painel/ev1");
    expect(screen.getByTestId("voce-eventos").getAttribute("href")).toBe("/eventos");
  });
});
