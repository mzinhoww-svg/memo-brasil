// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ConvidadoPostar } from "./ConvidadoPostar";
afterEach(cleanup);

const items = [
  { src: "a.jpg", on: true, state: "ok" as const },
  { src: "b.jpg", on: true, state: "enviando" as const },
  { src: "c.jpg", on: true, state: "fila" as const },
  { src: "d.jpg", on: true, state: "erro" as const },
  { src: "e.jpg", on: false },
];

it("mostra o status de cada foto: enviada, enviando, na fila e não subiu", () => {
  render(<ConvidadoPostar items={items} busy sendLabel="Enviando 2 de 4…" status="1 de 4 enviadas. Não feche esta tela." />);
  expect(screen.getByLabelText("Enviada")).toBeTruthy();
  expect(screen.getByLabelText("Enviando")).toBeTruthy();
  expect(screen.getByText("Na fila")).toBeTruthy();
  expect(screen.getByText("Não subiu")).toBeTruthy();
  expect(screen.getByText("1 de 4 enviadas. Não feche esta tela.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Enviando 2 de 4…" }).getAttribute("aria-disabled")).toBe("true");
});

it("depois de tudo enviado o botão vira confirmação e não reenvia", () => {
  const onSend = vi.fn();
  render(<ConvidadoPostar items={[{ src: "a.jpg", on: true, state: "ok" }]} done sendLabel="Foto enviada ✓" onSend={onSend} />);
  screen.getByRole("button", { name: "Foto enviada ✓" }).click();
  expect(onSend).not.toHaveBeenCalled();
});

it("sem status, mantém o texto de antes", () => {
  render(<ConvidadoPostar items={[{ src: "a.jpg", on: true }, { src: "b.jpg", on: true }]} />);
  expect(screen.getByRole("button", { name: "Enviar 2 fotos" })).toBeTruthy();
});
