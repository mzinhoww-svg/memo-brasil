import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ data: { event: undefined as unknown, loading: false, error: undefined as string | undefined, refresh: vi.fn() } }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "event-1" }) }));
vi.mock("@/features/app/hooks", () => ({ useEventData: () => m.data }));
vi.mock("@/features/studio/useBrandImages", () => ({ useBrandImages: () => ({}) }));
vi.mock("@/features/host-whatsapp/HostWhatsappOptIn", () => ({ HostWhatsappOptIn: () => null }));
import Pronto from "./page";
beforeEach(() => { m.data.event = undefined; m.data.error = undefined; m.data.refresh.mockReset().mockResolvedValue(undefined); });
describe("convite recém criado", () => {
 it("rede não é ausência e pode repetir sem perder a rota", async () => { m.data.error = "unavailable"; render(<Pronto />); expect(screen.queryByText("Não achamos esse evento.")).toBeNull(); fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" })); await waitFor(() => expect(m.data.refresh).toHaveBeenCalledOnce()); expect(screen.getByRole("link", { name: "Meus eventos" })).toHaveAttribute("href", "/eventos"); });
 it("acesso recusado é distinto de rede", () => { m.data.error = "forbidden"; render(<Pronto />); expect(screen.getByRole("alert")).toHaveTextContent(/acesso/); });
 it("ausência confirmada mantém mensagem de evento inexistente", () => { render(<Pronto />); expect(screen.getByText("Não achamos esse evento.")).toBeInTheDocument(); expect(screen.queryByRole("button", { name: "Tentar novamente" })).toBeNull(); });
});
describe("convite em um toque", () => {
 const event = { id: "event-1", code: "ABCD2345", title: "Emy e Igor", cameraStyle: "classica", category: "casamento", startAt: Date.parse("2027-03-14T23:00:00Z"), durationHours: 6, shotsPerPerson: 36, revealEnabled: true, revealAt: null, revealedAt: null, timezone: "America/Cuiaba" };
 it("o botão principal abre o WhatsApp com nome, dia, link e código do evento", () => {
  m.data.event = event; render(<Pronto />);
  const url = new URL(screen.getByRole("link", { name: "Mandar no WhatsApp" }).getAttribute("href")!);
  expect(url.origin).toBe("https://wa.me");
  const texto = url.searchParams.get("text")!;
  for (const t of ["Emy e Igor", "domingo, 14 de março", "/e/ABCD2345", "*ABCD2345*"]) expect(texto).toContain(t);
  expect(screen.getByText(/^💍 No casamento Emy e Igor, cada convidado/)).toBeInTheDocument();
 });
});
describe("imagem da câmera", () => {
 it("evento com estilo antigo (vintage) mostra uma embalagem que existe", () => {
  m.data.event = { id: "event-1", code: "ABC123", title: "Emy e Igor", category: "casamento", startAt: Date.parse("2027-03-14T23:00:00Z"), durationHours: 6, shotsPerPerson: 36, revealEnabled: true, revealAt: null, revealedAt: null, timezone: "America/Cuiaba", cameraStyle: "vintage" };
  const { container } = render(<Pronto />);
  const srcs = [...container.querySelectorAll("img")].map((i) => i.getAttribute("src") ?? "").filter((s) => s.includes("/revela/turma/landing-"));
  expect(srcs.length).toBeGreaterThan(0);
  for (const src of srcs) {
   expect(src).not.toContain("vintage");
   expect(existsSync(join(process.cwd(), "public", src.split("?")[0]))).toBe(true);
  }
 });
});
