// @vitest-environment jsdom
/** Números com a palavra certa e telas sem conteúdo com texto próprio (achados das jornadas da nova marca). */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CvFestaRevelada, type CvFestaReveladaProps } from "./convidado/CvFesta";
import { AnfitriaoConvidados } from "./screens/AnfitriaoConvidados";
import { AnfitriaoInicio, HOST_HOME_REF } from "./screens/AnfitriaoInicio";
import { CameraNome } from "./screens/CameraNome";
import { FeedComentarios } from "./screens/FeedComentarios";
import { PainelExcluir } from "./screens/PainelExcluir";

afterEach(cleanup);
const nada = () => undefined;
const foto = { id: "a", thumb: "", full: "", author: "Bia", avatar: "B", pose: "pose 1", stamp: "", likes: 0, comments: 0, liked: false } as CvFestaReveladaProps["photos"][number];
const festa = (photos: CvFestaReveladaProps["photos"], live = false) => render(
  <CvFestaRevelada stamp="Sáb" title="Festa" live={live} revealLine="" tabs={{ current: "festa", hrefs: {} } as unknown as CvFestaReveladaProps["tabs"]}
    photos={photos} total={photos.length} people={[]} onOpen={nada} onLike={nada} onComments={nada} onShare={nada} onMore={nada} />);

describe("Festa revelada", () => {
  it("uma foto é \"1 foto\"", () => { festa([foto]); expect(screen.getByRole("heading", { name: "1 foto" })).toBeTruthy(); });
  it("sem fotos depois da festa: diz que ninguém fotografou, sem pedir foto nem botões de lista e grade", () => {
    festa([]);
    expect(screen.getByRole("heading", { name: "O filme veio vazio." })).toBeTruthy();
    expect(screen.queryByText(/Fotografe/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver em grade" })).toBeNull();
  });
  it("sem fotos com a festa rolando: chama para fotografar", () => { festa([], true); expect(screen.getByText(/Fotografe/)).toBeTruthy(); });
});

it.each([[0, /^Os convites, os comentários/], [1, /^A foto, os comentários/], [6, /^As 6 fotos, os comentários/]])("excluir com %i foto(s)", (n, texto) => {
  render(<PainelExcluir photos={n} />);
  expect(screen.getByText(texto)).toBeTruthy();
});

it("convidados: a lista vazia não deixa um título solto", () => {
  render(<AnfitriaoConvidados guests={[]} missing={10} />);
  expect(screen.queryByText("Fotografando agora")).toBeNull();
  expect(screen.getByText("Ainda não entraram")).toBeTruthy();
});

it("comentários: a folha vazia convida a escrever, e não aparece enquanto carrega", () => {
  const { rerender } = render(<FeedComentarios comments={[]} count={0} />);
  expect(screen.queryByText(/Nenhum comentário ainda/)).toBeNull();
  rerender(<FeedComentarios comments={[]} count={0} empty />);
  expect(screen.getByText(/Nenhum comentário ainda/)).toBeTruthy();
});

it("depois da festa o botão do cartão não promete câmera", () => {
  render(<AnfitriaoInicio hero={{ ...HOST_HOME_REF.hero!, live: false, openLabel: "Ver a festa" }} shelf={[]} />);
  expect(screen.getByRole("link", { name: "Ver a festa" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Abrir câmera" })).toBeNull();
});

it("a prévia de casamento escreve o nome digitado no lugar do casal de exemplo", () => {
  const { container } = render(<CameraNome wrap="casamento" name="Zoë e Łukasz" keyboard={false} onName={nada} />);
  expect(container.querySelector(".namepreview__casal")?.textContent).toBe("Zoë e Łukasz");
});
