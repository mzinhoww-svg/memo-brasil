import { expect, test } from "@playwright/test";
import { acceptTerms, seedHost, escolheHoje } from "./helpers";

test("assistente Revela: os passos com as telas do desenho (contador de 7), e a câmera é criada com o filme escolhido", async ({ page }) => {
  const next = () => page.getByRole("button", { name: "Próximo" }).click();
  await page.goto("/criar");
  await seedHost(page, "Emy");

  // 1 · Escolha a câmera
  await expect(page.getByRole("heading", { name: "Escolha a câmera" })).toBeVisible();
  await expect(page.getByText("1/7")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveText(["Festa", "Casamento", "Aniversário", "Noite"]);
  await page.getByRole("radio", { name: "Casamento" }).click();
  await expect(page.getByText("Branca e dourada, para o grande dia.")).toBeVisible();
  await expect(page.getByAltText("Câmera com embalagem Casamento")).toBeVisible();
  await next();

  // 2 · Nome do evento: prévia da embalagem, chips e campo real (sem teclado desenhado)
  await expect(page.getByRole("heading", { name: "Nome do evento" })).toBeVisible();
  await expect(page.getByText("2/7")).toBeVisible();
  await expect(page.getByAltText("Câmera Casamento")).toHaveAttribute("src", "/revela/turma/landing-casamento.webp");
  await expect(page.getByText("espaço", { exact: true })).toHaveCount(0);
  await next();
  await expect(page.getByText(/^Escolha o nome do evento\./)).toBeVisible(); // vazio: não avança
  await page.getByRole("group", { name: "Sugestões de nome" }).getByRole("button").first().click();
  await expect(page.getByLabel("Nome do evento")).not.toHaveValue("");
  await page.getByLabel("Nome do evento").fill("Ana & Leo");
  await next();

  // 3 · Quando é a festa?
  await expect(page.getByRole("heading", { name: "Quando é a festa?" })).toBeVisible();
  await expect(page.getByText("3/7")).toBeVisible();
  await expect(page.getByLabel("Começa")).toHaveCount(0); // nada vem escolhido
  await escolheHoje(page);
  await expect(page.getByText("Câmera aberta", { exact: true })).toBeVisible();
  await expect(page.getByText(/^Horário de .+\. Dá para mudar depois nos ajustes\.$/)).toBeVisible();
  await page.getByLabel("Começa").fill("22:00");
  await page.getByLabel("Termina").fill("02:00"); // vira a meia-noite
  await expect(page.getByText(/02:00 · \S+/)).toBeVisible();
  await next();

  // 4 · Quando revelar? (logo depois de "Quando é a festa?")
  await expect(page.getByRole("heading", { name: "Quando revelar?" })).toBeVisible();
  for (const t of ["Quando a festa acabar", "No dia seguinte", "Um dia depois", "Escolher dia e hora"]) await expect(page.getByRole("button", { name: new RegExp(t) })).toBeVisible();
  await expect(page.getByText(/^Todo mundo recebe o aviso (no|na) .+, às 12:00\.$/)).toBeVisible();
  await page.getByRole("button", { name: /Escolher dia e hora/ }).click();
  await page.getByLabel("Dia e hora da revelação").fill("2000-01-01T10:00");
  await next();
  await expect(page.getByRole("heading", { name: "Quando revelar?" })).toBeVisible(); // passado: não avança
  await page.getByRole("button", { name: /No dia seguinte/ }).click();
  await next();

  // as poses saíram do assistente: o número vem do plano escolhido no fim

  // 6 · Qual filme? duas fotos reais lado a lado
  await expect(page.getByRole("heading", { name: "Qual filme?" })).toBeVisible();
  await expect(page.getByText("5/7")).toBeVisible();
  await expect(page.getByAltText("Sem filme")).toHaveAttribute("src", "/revela/demo/filme-natural.webp");
  await expect(page.getByAltText("Com filme 35mm")).toHaveAttribute("src", "/revela/demo/filme-35.webp");
  await expect(page.getByRole("radio", { name: "Filme 35mm" })).toBeChecked();
  await page.getByRole("radio", { name: "Natural" }).click();
  await expect(page.getByText(/^Natural: a foto como a câmera do celular viu/)).toBeVisible();
  await next();

  // 7 · Quem vê o quê
  await expect(page.getByRole("heading", { name: "Quem vê o quê" })).toBeVisible();
  await expect(page.getByText("6/7")).toBeVisible();
  await expect(page.getByRole("switch", { name: "Convidados veem o feed" })).toBeChecked();
  // "Permitir baixar em alta" vale de verdade (events.guest_download_high): ligado por padrão no assistente
  await expect(page.getByRole("switch", { name: "Permitir baixar em alta" })).toBeChecked();
  await next();

  // 8 · Escolha o plano (sem catálogo de planos, no modo local, o passo se chama "Tudo pronto")
  await expect(page.getByRole("heading", { name: /^(Escolha o plano|Tudo pronto)$/ })).toBeVisible();
  await expect(page.getByText("7/7")).toBeVisible();
  if (await page.getByRole("radio", { name: /^Grátis/ }).count()) await expect(page.getByRole("radio", { name: /^Grátis/ })).toBeChecked();
  await page.getByRole("button", { name: "Criar câmera" }).click();
  await acceptTerms(page);
  await page.waitForURL(/\/criar\/pronto\//);

  // o filme escolhido ficou gravado no evento e aparece nos ajustes do painel
  const id = page.url().split("/criar/pronto/")[1].split(/[/?#]/)[0];
  await page.goto(`/painel/${id}/configuracoes`);
  await expect(page.getByRole("button", { name: "Filme natural" })).toBeVisible();
});
