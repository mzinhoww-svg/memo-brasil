import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { CommentsApi } from "@/features/comments/service";
import type { FeedPostData } from "@/revela/screens/FeedEvento";
import { CommentsOverlay } from "./CommentsOverlay";

const comentario = { id: "c1", photoId: "p1", authorId: "u2", authorName: "Rafa Lima", body: "Que noite", createdAt: 0, likes: 0, likedByMe: false, mine: false };
const api = { list: vi.fn(async () => [comentario]), post: vi.fn(), toggleLike: vi.fn(), remove: vi.fn(), report: vi.fn() } as unknown as CommentsApi;
const post = { id: "p1", src: "", author: "Rafa", avatar: "R", likes: 0, comments: 1 } as unknown as FeedPostData;

function Tela() {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button onClick={() => setAberta(true)}>Comentar</button>
      {aberta && <CommentsOverlay api={api} photoId="p1" post={post} title="Festa" me="Ana" now={60_000} onClose={() => setAberta(false)} onChanged={() => {}} />}
    </>
  );
}
const abre = async () => {
  render(<Tela />);
  const botao = screen.getByRole("button", { name: "Comentar" });
  botao.focus();
  fireEvent.click(botao);
  await screen.findByText("Que noite");
  return botao;
};

describe("folha de comentários", () => {
  it("o foco entra ao abrir, Esc fecha e o foco volta para quem abriu", async () => {
    const botao = await abre();
    const folha = screen.getByRole("dialog");
    expect(folha.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(botao);
  });
  it("Tab não sai da folha", async () => {
    await abre();
    const folha = screen.getByRole("dialog");
    fireEvent.keyDown(document.activeElement!, { key: "Tab", shiftKey: true });
    expect(folha.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: "Tab" });
    expect(folha.contains(document.activeElement)).toBe(true);
  });
  it("denunciar mostra o comentário denunciado", async () => {
    await abre();
    fireEvent.click(screen.getByRole("button", { name: /Denunciar/ }));
    expect(screen.getByText("Que noite").closest("blockquote")).not.toBeNull();
  });
});
