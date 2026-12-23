import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { PainelFrame } from "@/components/revela/PainelFrame";
import { PainelFases, painelFasesExemplo } from "./screens/PainelFases";
import { nomeDaRota, sairDaLista, voltarParaLista } from "./linha-titulo";

const base = "/painel/e1", area = `${base}/convidados`;
const painel = () => {
  const p = painelFasesExemplo("festa");
  return <PainelFases {...p} settingsHref={`${base}/configuracoes`} links={{ ...p.links, convidados: { sub: "32", href: area } }} />;
};
afterEach(() => { push.mockClear(); window.history.replaceState(null, "", "/"); });

describe("da linha ao título, e de volta à mesma linha", () => {
  it("a linha e o título da área usam o mesmo nome; a visão geral e rotas de fora não têm", () => {
    expect(nomeDaRota(area)).toBe("painel-convidados");
    expect(nomeDaRota(base)).toBeUndefined();
    expect(nomeDaRota("#")).toBeUndefined();
  });
  it("a seta volta sem ir para o alto, e a lista rola e foca a linha tocada, uma vez só", () => {
    const rolar = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    vi.stubGlobal("scrollY", 640);
    const lista = render(painel());
    const linha = screen.getByRole("link", { name: /Convidados/ });
    linha.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(linha);
    lista.unmount();
    window.history.replaceState(null, "", area);
    const tela = render(<PainelFrame title="Convidados" nome="painel-convidados" backHref={base}><p>x</p></PainelFrame>);
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(push).toHaveBeenCalledWith(base, { scroll: false });
    tela.unmount();
    const volta = render(painel());
    expect(rolar).toHaveBeenCalledWith(0, 640);
    expect(screen.getByRole("link", { name: /Convidados/ })).toHaveFocus();
    volta.unmount();
    rolar.mockClear();
    render(painel());
    expect(rolar).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
  it("pelo menu lateral da visão geral, a volta devolve o foco ao item dele", () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    const quadro = (atual: string, corpo: React.ReactNode, titulo = "Painel") => (
      <PainelFrame title={titulo} backHref={base} tabs={[base, area, `${base}/plano`].map((href) => ({ href, label: href, icon: "qr", current: href === atual }))}>{corpo}</PainelFrame>
    );
    const item = () => screen.getByRole("navigation", { name: "Seções do painel" }).querySelector<HTMLElement>(`a[href="${area}"]`)!;
    // no computador a lista de áreas não está na tela: aqui ela nem é desenhada
    const p = painelFasesExemplo("festa"), resumo = <PainelFases {...p} settingsHref={`${base}/configuracoes`} />;
    const { rerender } = render(quadro(base, resumo));
    item().addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(item());
    window.history.replaceState(null, "", area);
    rerender(quadro(area, <p>x</p>));
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(push).toHaveBeenCalledWith(base, { scroll: false });
    rerender(quadro(base, resumo));
    expect(item()).toHaveFocus();
  });
  it("quem saiu por outra linha, ou chegou por link direto, volta para o alto", () => {
    expect(voltarParaLista(base, area)).toBe(false);
    sairDaLista(base, `${base}/convites`);
    expect(voltarParaLista(base, area)).toBe(false);
    expect(voltarParaLista("/painel/outro", `${base}/convites`)).toBe(false);
  });
});
