import { expect, type Page } from "@playwright/test";
import { medirContraste, naoMedidas, reprovadas } from "./marca/contraste";
import { alvosPequenos, controlesCobertos, obturadorApertado, rolagemHorizontal, textosCortados } from "./marca/corte";
import { assentar, test } from "./marca/pagina";

/** Prova dos medidores: pares conhecidos, sem o app. Medidor que não acusa nada passaria em tudo. */
const montar = async (page: Page, corpo: string) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setContent(`<!doctype html><style>html{color-scheme:light}body{margin:0;font:16px/24px sans-serif;background:#fff;color:#000}p{margin:0;padding:8px}</style>${corpo}`);
  await assentar(page);
};
const reprovados = async (page: Page) => reprovadas((await medirContraste(page)).medidas).map((m) => m.texto);

test.describe("contraste", () => {
  const degrade = (claro: number) => `background:linear-gradient(90deg,#000 ${claro}%,#777 ${claro}%)`;
  const ACUSA: [string, string][] = [
    ["cinza claro no branco", `<p style="color:#999">alvo</p>`],
    ["texto da cor do fundo", `<p style="color:#111;background:#111">alvo</p>`],
    ["branco sobre o laranja da marca", `<p style="color:#fff;background:#FF5B2E">alvo</p>`],
    ["cor boa esmaecida por opacity", `<div style="opacity:.35"><p>alvo</p></div>`],
    ["cor translúcida", `<p style="color:rgb(0 0 0 / .4)">alvo</p>`],
    ["fundo ruim só em parte do texto", `<p style="color:#fff;padding:0;width:max-content;${degrade(70)};background-color:#000">alvo com fundo que muda no fim da linha</p>`],
    ["sombra não salva", `<p style="color:#fff;text-shadow:0 0 4px #000,0 0 4px #000">alvo</p>`],
    ["foto atrás do texto", `<div style="position:relative"><img alt="" style="width:200px;height:40px;display:block" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='40'%3E%3Crect width='200' height='40' fill='%23ddd'/%3E%3C/svg%3E"><span style="position:absolute;left:4px;top:8px;color:#fff">alvo</span></div>`],
    ["camada decorativa por cima", `<div style="position:relative"><p style="color:#999">alvo</p><i style="position:absolute;inset:0;background:rgb(0 0 0 / .01);pointer-events:none"></i></div>`],
    ["texto cortado por reticências", `<p style="color:#999;width:80px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">alvo bem comprido que não cabe</p>`],
    ["fim de uma área com rolagem", `<div style="height:300px;overflow-y:auto"><div style="height:2000px"></div><p style="color:#999">alvo</p></div>`],
    ["fim de um carrossel com encaixe", `<div style="display:flex;width:300px;overflow-x:auto;scroll-snap-type:x mandatory"><p style="flex:none;width:284px;scroll-snap-align:start">ok</p><p style="flex:none;width:284px;scroll-snap-align:start;color:#999">alvo</p></div>`],
    ["fim da página", `<div style="height:3000px"></div><p style="color:#999">alvo</p>`],
    ["por baixo da parte transparente de uma imagem", `<div style="position:relative"><p style="color:#999">alvo</p><img alt="" style="position:absolute;inset:0;width:200px;height:40px" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='40'%3E%3Crect x='150' width='50' height='40' fill='%23000'/%3E%3C/svg%3E"></div>`],
    ["texto girado", `<p style="margin:60px;width:max-content;color:#999;transform:rotate(-12deg)">alvo girado</p>`],
    ["valor de campo", `<input value="alvo" style="color:#999;background:#fff">`],
    ["texto de exemplo de campo", `<style>input::placeholder{color:#aaa}</style><input placeholder="alvo" style="background:#fff">`],
    ["texto em svg", `<svg width="200" height="40"><rect width="200" height="40" fill="#fff"/><text x="4" y="24" fill="#999">alvo</text></svg>`],
    ["véu translúcido por cima, sem toque", `<div style="position:relative"><p>alvo</p><i style="position:absolute;inset:0;background:rgb(255 255 255 / .7);pointer-events:none"></i></div>`],
    ["véu translúcido em ::after", `<style>.veu::after{content:"";position:absolute;inset:0;background:rgb(255 255 255 / .7);pointer-events:none}</style><div class="veu" style="position:relative"><p>alvo</p></div>`],
    ["cor boa esmaecida por filter", `<div style="filter:opacity(.35)"><p>alvo</p></div>`],
    ["véu translúcido por cima, com toque", `<div style="position:relative"><p>alvo</p><i style="position:absolute;inset:0;background:rgb(255 255 255 / .7)"></i></div>`],
    ["degradê por cima, com toque", `<div style="position:relative"><p>alvo</p><i style="position:absolute;inset:0;background:linear-gradient(rgb(255 255 255 / .7),rgb(255 255 255 / .6))"></i></div>`],
    ["texto que a tela corta abaixo da dobra", `<div style="height:100dvh;overflow:hidden"><div style="height:900px"></div><p style="color:#999">alvo</p></div>`],
    ["primeiro cartão de um carrossel no meio da página", `<div style="height:1500px"></div><div style="display:flex;overflow-x:auto">${["alvo", "dois", "três", "quatro"].map((t, i) => `<p style="flex:none;width:300px;color:${i ? "#000" : "#999"}">${t}</p>`).join("")}</div><div style="height:1500px"></div>`],
    ["último cartão de um carrossel no meio da página", `<div style="height:1500px"></div><div style="display:flex;overflow-x:auto">${["um", "dois", "três", "alvo"].map((t) => `<p style="flex:none;width:300px;color:${t === "alvo" ? "#999" : "#000"}">${t}</p>`).join("")}</div>`],
  ];
  for (const [nome, html] of ACUSA) test(`acusa: ${nome}`, async ({ tela }) => {
    await montar(tela, html);
    expect(await reprovados(tela)).toEqual([expect.stringMatching(/^alvo/)]);
  });

  const ACEITA: [string, string][] = [
    ["preto no branco", `<p>ok</p>`],
    ["tinta sobre o azul da marca", `<p style="color:#0B0C0F;background:#00A4D1">ok</p>`],
    ["texto grande a 3:1", `<p style="font-size:24px;line-height:32px;color:#8a8a8a">ok</p>`],
    ["sublinhado e borda da cor do texto", `<p style="padding:0;border-bottom:1px solid"><u>ok</u></p>`],
    ["carimbo girado com borda da cor do texto", `<div style="padding:60px"><b style="display:inline-block;padding:4px 8px;border:3px solid;transform:rotate(-12deg)">ok</b></div>`],
    ["ícone com currentColor não some da conta", `<p style="color:#fff;background:#000">ok <svg width="10" height="10"><rect width="10" height="10" fill="currentColor"/></svg></p>`],
    ["véu que não estraga a leitura", `<div style="position:relative"><p>ok</p><i style="position:absolute;inset:0;background:rgb(255 255 255 / .2)"></i></div>`],
  ];
  for (const [nome, html] of ACEITA) test(`aceita: ${nome}`, async ({ tela }) => {
    await montar(tela, html);
    const { medidas } = await medirContraste(tela);
    expect(medidas.map((m) => m.texto)).toEqual(["ok"]);
    expect(reprovadas(medidas)).toEqual([]);
  });

  test("a razão bate com a conta da WCAG", async ({ tela }) => {
    await montar(tela, `<p style="color:#767676">cinza</p><p style="color:#0B0C0F;background:#00A4D1">azul</p>`);
    const { medidas } = await medirContraste(tela);
    expect(medidas.map((m) => m.razao)).toEqual([4.54, 6.73]);
  });

  const COBRE = "position:absolute;inset:0;background:#fff";
  test("falha com o que ficou sem medida e sem motivo", async ({ tela }) => {
    await montar(tela, `<div style="position:relative"><p>coberto</p><div style="${COBRE}"></div></div>
      <div style="position:relative"><p>atrás do texto</p><p style="${COBRE}">por cima</p></div>
      <div style="height:0;overflow:hidden"><p>cortado</p></div>
      <p style="background:linear-gradient(#000,#333);background-clip:text;-webkit-text-fill-color:transparent">degradê</p>`);
    const { medidas, semMedida } = await medirContraste(tela);
    expect(medidas.map((m) => m.texto)).toEqual(["por cima"]);
    expect(naoMedidas(semMedida)).toEqual(["degradê", "coberto", "atrás do texto", "cortado"].map((t) => expect.stringContaining(`"${t}"`)));
  });

  test("aceita sem medida só com motivo da lista", async ({ tela }) => {
    await montar(tela, `<a class="rv-skip" style="position:absolute;top:-100px">pular</a><span class="rv-sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden">leitor</span>
      <details><summary>pergunta</summary><p>resposta</p></details><p aria-disabled="true" style="color:#999">parado</p>
      <div style="position:relative"><p>fundo</p><div role="dialog" style="${COBRE}"></div></div>`);
    const { medidas, semMedida } = await medirContraste(tela);
    expect(medidas.map((m) => m.texto)).toEqual(["pergunta"]);
    expect(semMedida.map((s) => [s.texto, s.motivo])).toEqual([["pular", "atalho de teclado, só aparece com foco"], ["leitor", "só para leitor de tela"], ["resposta", "pergunta fechada"], ["parado", "desabilitado (aria-disabled)"], ["fundo", "atrás de folha aberta"]]);
    expect(naoMedidas(semMedida)).toEqual([]);
  });

  test("deixa de fora o desabilitado, o aria-hidden e o transparente", async ({ tela }) => {
    await montar(tela, `<button disabled style="color:#999">desabilitado</button><p aria-hidden="true" style="color:#999">enfeite</p><p style="opacity:0;color:#999">apagado</p>`);
    expect(await medirContraste(tela)).toEqual({ medidas: [], semMedida: [] });
  });

  test("devolve a página como estava", async ({ tela }) => {
    await montar(tela, `<p style="pointer-events:none">ok</p>`);
    const antes = await tela.content();
    await medirContraste(tela);
    expect(await tela.content()).toBe(antes);
  });
});

test.describe("layout", () => {
  const caixa = (estilo: string, texto = "palavra muito comprida que passa da caixa") => `<div style="width:100px;white-space:nowrap;${estilo}">${texto}</div>`;

  test("acusa a rolagem horizontal e quem a causa", async ({ tela }) => {
    await montar(tela, `<div class="larga" style="width:500px;height:10px"></div>`);
    expect(await rolagemHorizontal(tela)).toEqual(["rolagem horizontal de 110px (div.larga)"]);
  });

  test("acusa texto cortado dos dois lados e embaixo", async ({ tela }) => {
    await montar(tela, caixa("overflow:hidden") + `<div class="baixa" style="height:30px;overflow:hidden"><p>um</p><p>dois</p></div>`);
    expect(await textosCortados(tela)).toEqual([expect.stringContaining("palavra"), expect.stringMatching(/"dois" por div\.baixa/)]);
  });

  test("aceita reticências, carrossel e texto só para leitor de tela", async ({ tela }) => {
    await montar(tela, caixa("overflow:hidden;text-overflow:ellipsis") + `<div class="stories" style="width:100px;white-space:nowrap;overflow-x:auto">um carrossel que passa da caixa</div>` + `<span style="position:absolute;width:1px;height:1px;overflow:hidden">leitor</span><b style="position:absolute;min-width:52px;overflow:hidden;clip:rect(0,0,0,0);height:1px">27</b>`);
    expect(await textosCortados(tela)).toEqual([]);
    expect(await rolagemHorizontal(tela)).toEqual([]);
  });

  test("acusa botão coberto e aceita o que rola até aparecer", async ({ tela }) => {
    await montar(tela, `<button style="display:block">debaixo da barra</button><div style="position:fixed;inset:0 0 auto;height:60px;background:#000"></div><div style="height:2000px"></div><button style="margin-bottom:600px">no fim</button>`);
    expect(await controlesCobertos(tela)).toEqual([expect.stringMatching(/^"debaixo da barra" coberto por div/)]);
  });

  test("acusa rolagem de lado escondida numa área que rola para baixo", async ({ tela }) => {
    await montar(tela, `<div class="lista" style="height:100px;overflow-y:auto"><div style="width:500px;height:300px"></div></div>`);
    expect(await rolagemHorizontal(tela)).toEqual([expect.stringMatching(/^div\.lista rola \d+px de lado$/)]);
  });

  test("acusa texto fora dos lados da janela mesmo com overflow-x: clip na página", async ({ tela }) => {
    await montar(tela, `<style>html,body{overflow-x:clip}</style><p style="width:max-content;margin-left:300px">passa da direita</p><p style="margin-left:-40px">passa da esquerda</p>`);
    expect(await textosCortados(tela)).toEqual([expect.stringMatching(/direita" por borda da janela/), expect.stringMatching(/esquerda" por borda da janela/)]);
  });

  test("reticências só perdoam o próprio eixo e não escondem corte de quem está em volta", async ({ tela }) => {
    const reticencias = "overflow:hidden;text-overflow:ellipsis";
    await montar(tela, caixa(`${reticencias};height:10px`, "baixo demais para a letra") + `<div class="fora" style="width:60px;overflow:hidden">${caixa(reticencias)}</div>`
      + `<div style="width:100px;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2">texto longo que ocupa bem mais de duas linhas</div>`);
    expect(await textosCortados(tela)).toEqual([expect.stringMatching(/"baixo demais/), expect.stringMatching(/"palavra.*por div\.fora/)]);
  });

  test("acusa botão coberto só numa borda e o que só apareceria rolando área travada", async ({ tela }) => {
    await montar(tela, `<div style="position:relative;width:200px"><button style="display:block;width:200px;height:48px">meio livre</button><i class="ponta" style="position:absolute;right:0;top:0;width:30px;height:48px"></i></div>
      <div style="height:100px;overflow:hidden"><div style="height:300px"></div><button>preso</button></div>`);
    expect(await controlesCobertos(tela)).toEqual([expect.stringMatching(/^"meio livre" coberto por i\.ponta/), expect.stringMatching(/^"preso"/)]);
  });

  test("acusa botão coberto por barra que só entra depois de rolar", async ({ tela }) => {
    await montar(tela, `<div style="height:2000px"></div><button>no rodapé</button><div class="barra" style="position:fixed;inset:auto 0 0;height:60px;visibility:hidden;background:#000"></div>`);
    await tela.evaluate(() => addEventListener("scroll", () => requestAnimationFrame(() => { document.querySelector<HTMLElement>(".barra")!.style.visibility = scrollY > 0 ? "visible" : "hidden"; })));
    expect(await controlesCobertos(tela)).toEqual([expect.stringMatching(/^"no rodapé" coberto por div\.barra/)]);
  });

  test("acusa alvo pequeno, também quando o vizinho cobre parte dele", async ({ tela }) => {
    await montar(tela, `<button style="display:block;width:30px;height:60px;padding:0">fino</button><div style="position:relative;margin-top:80px"><button style="display:block;width:100px;height:44px">coberto embaixo</button><i style="position:absolute;left:0;top:34px;width:100px;height:20px"></i></div>`);
    expect(await alvosPequenos(tela)).toEqual([expect.stringMatching(/"fino".* 30x60$/), expect.stringMatching(/"coberto embaixo".* \d+x34$/)]);
  });

  test("aceita alvo ampliado por ::before, por rótulo e link no meio da frase", async ({ tela }) => {
    await montar(tela, `<style>.maior{position:relative;display:block;margin:40px;width:24px;height:24px;padding:0;border:0}.maior::before{content:"";position:absolute;inset:-10px}</style><button class="maior" aria-label="fechar"></button>
      <label style="display:flex;align-items:center;justify-content:center;width:200px;height:48px"><input type="checkbox"></label><p>leia os <a href="#t">termos</a> antes</p>`);
    expect(await alvosPequenos(tela)).toEqual([]);
  });

  test("acusa obturador oval ou encostado", async ({ tela }) => {
    const linha = (largura: number, vao: number) => `<div class="body-row" style="display:flex;gap:${vao}px"><i class="rv-counter" style="width:50px"></i><i class="shutter" style="flex:none;width:${largura}px;height:96px"></i><i class="wheel" style="width:50px"></i></div>`;
    await montar(tela, linha(75, 0));
    expect(await obturadorApertado(tela)).toEqual(["obturador oval: 75.0x96.0", "obturador a 0.0px do contador", "obturador a 0.0px da roda"]);
    await montar(tela, linha(96, 12));
    expect(await obturadorApertado(tela)).toEqual([]);
  });
});
