import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CvFestaRevelada, type CvFestaReveladaProps } from "./CvFesta";
import { CvFotos, type CvFotosProps } from "./CvFotos";

const tabs = { active: "festa", onTab: vi.fn(), onShoot: vi.fn() } as unknown as CvFotosProps["tabs"];
const foto = { id: "f1", author: "Ana", avatar: "A", pose: "Pose 1", stamp: "14 mar · 20:10", thumb: "a.webp", likes: 0, comments: 0, liked: false } as unknown as CvFotosProps["mine"][number];

describe("Fotos: a etiqueta diz a verdade sobre a revelação", () => {
  const tela = (p: Partial<CvFotosProps>) => render(<CvFotos tabs={tabs} revealLine="Revela dom, 12:00" revealed used={1} total={10} takenAt={[]} mine={[foto]} onOpen={vi.fn()} canShoot={false} {...p} />);
  it.each([
    ["anfitrião antes da hora: vê as fotos, etiqueta de guardada", { guardada: true }, "guardada", 1],
    ["depois da revelação", { guardada: false }, "revelada", 1],
    ["convidado antes da hora: etiqueta de guardada, sem fotos", { revealed: false }, "guardada", 0],
  ] as const)("%s", (_, p, fase, fotos) => {
    const { container } = tela(p);
    expect(container.querySelector(".fase-tag")).toHaveAttribute("data-fase", fase);
    expect(screen.queryAllByRole("button", { name: "Abrir sua Pose 1" })).toHaveLength(fotos);
  });
});

describe("Festa: a contagem é o título da lista", () => {
  const pessoas = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Pessoa ${i}`, avatar: "P" }));
  const tela = (p: Partial<CvFestaReveladaProps>) => render(<CvFestaRevelada stamp="Sáb, 14 mar" title="Festa" live={false} revealLine="Revelou dom" tabs={tabs} photos={[foto]} total={1} people={pessoas(1)}
    onOpen={vi.fn()} onLike={vi.fn()} onComments={vi.fn()} onShare={vi.fn()} onMore={vi.fn()} {...p} />);
  it.each([
    [16, 5, "16 fotos de 5 pessoas"], [1, 1, "1 foto de 1 pessoa"], [16, 0, "16 fotos"], [1240, 60, "1.240 fotos de 60 pessoas"], [0, 0, "0 fotos"],
  ])("%s fotos de %s pessoas", (total, n, titulo) => {
    tela({ total, people: pessoas(n), photos: total ? [foto] : [] });
    expect(screen.getByRole("heading", { level: 2, name: titulo })).toBeInTheDocument();
  });
  it("anfitrião antes da hora: avisa que só ele vê", () => {
    tela({ guardada: true });
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Só você vê por enquanto");
  });
});
