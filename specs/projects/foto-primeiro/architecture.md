---
status: complete
---

# Arquitetura

Base: `70f04da`. As propostas visuais já existem no PR 89 (rascunho). Itens 1 a 6: só `web/`, sem migração e sem Edge Function. Item 7: migração, Edge Function e `web/`, em PR separado.

## O que o PR 89 já tem e o que falta

| Item | Já feito | Falta |
|---|---|---|
| 1 Avisos | `naHora` em `ConvidadoPermissao`, `guardada` em `CvFotos` | teste de cada linha da tabela |
| 2 Festa | `CvFestaRevelada` nova | teste de altura da primeira foto; tirar `.festa-filme--aberto` se ficar sem uso |
| 3 Painel | faixa `recentes` | não pedir URL quando guardada; foco ao voltar no computador; testes |
| 4 Câmera | `TurmaComNome` | levar o nome, voo da câmera, 60 letras, `aria-live`, tirar o 3D, testes de navegador |
| 5 Topo | CSS | margem negativa vira posição no fluxo; medir em 360 e 390 |
| 6 Preços | pronto, com contato e `#oferta` | nada |

Ao aprovar, sai a palavra "PROPOSTA" dos comentários.

## 1. Avisos

`naHora = !event.revealEnabled` (`postar/page.tsx`). `guardada = !isRevealed(event, now)` (`FotosAba.tsx`). `revealed` continua controlando o que se vê; `guardada` só controla a etiqueta.

## 3. Painel

Em `painel/[id]/page.tsx`, hoje `usePhotoUrls(recentes, "thumb")` roda sempre, e o quadro azul só esconde o resultado. Passa a:

```ts
const urls = usePhotoUrls(cor === "revelada" ? recentes : SEM_FOTOS, "thumb"); // SEM_FOTOS: constante do módulo, para não refazer o efeito
```

O quadro reserva o espaço (`aspect-ratio: 1`), então a imagem não empurra nada ao chegar. `cor` precisa ser calculada antes do hook.

**Foco ao voltar.** Hoje `chegarNaLista` foca a linha tocada (`.pcard`), que no computador fica escondida, e foco em elemento escondido não acontece. A partir de 1080 px, focar o item do menu lateral com o mesmo `href`. No celular nada muda. Os itens do menu vêm de `PainelShell.tsx` e já têm teste de que trazem todas as partes.

## 4. Câmera com o nome

**Transporte do nome.** Módulo novo `web/src/features/events/nome-do-site.ts`:

```ts
const CHAVE = "revela:nome-da-festa";
guardarNome(nome: string): void   // trim, corta em 60; vazio apaga
lerNome(): string                 // "" se não houver ou se o navegador bloquear
apagarNome(): void
```

- `sessionStorage`, sempre com `try/catch`. Fica na aba, então sobrevive à ida e volta do Google.
- `TurmaComNome` grava no clique de "Usar esta câmera". O exemplo do campo nunca é gravado.
- `CreateWizard` lê no mesmo efeito que já lê `?embalagem=` e só preenche se o título estiver vazio. Apaga quando o evento é criado.
- `nextDoAssistente` (`safe-next.ts`) **não muda**: o nome não entra em URL.
- O nome é texto comum no React, sem HTML.

Descartado: `?nome=` no endereço (vaza para relatórios e histórico) e `localStorage` (o nome reapareceria semanas depois, em outra festa).

**Voo.** `TurmaComNome` chama `decolar()` (`voo-mascote.ts`) com o retângulo de `.nv-tn__cam`, com as mesmas guardas de tecla modificadora de `Turma.tsx`. `usePouso` não muda.

**Saída do 3D.** `turma3d.ts` é o único uso de `three` em `web/`. Apagar `Turma.tsx`, `turma3d.ts`, a dependência no `package.json` e no lock, a exceção em `styles/no-hex.test.ts` e o CSS que sobrar (`.nv-palco`, `.nv-reserva`, `.nv-rotulos`, `.nv-guia`, `.nv-seta`, `.nv-usar`). As imagens `public/revela/turma/*` ficam. Conferir a menção à turma no `DESIGN.md`.

## 7. R$ 9,90 sem contador

O preço hoje é travado no banco: `plans.offer_only = true` em `ate50` tira o plano do catálogo, e `payments_quote_internal` recusa a compra sem uma oferta viva em `funnel_leads`. Tirar só o relógio da tela deixaria o pagamento recusar quem demora.

**Migração** `<data>_ate50_plano_normal.sql`:

1. `update plans set offer_only = false where code = 'ate50'`. Com isso `list_public_plans` passa a trazê-lo.
2. `create or replace payments_quote_internal`, a partir da **definição que está em produção** (ler antes com `pg_get_functiondef`; no repositório a última é `20261218000200`), trocando só a regra do desconto: `not v_offer_only` vira `pl.code <> public.funnel_offer_plan()`. Sem isso, o desconto de 20% levaria o plano a R$ 7,92.
3. `funnel_leads.offer_expires_at` e as funções do funil ficam como estão. O lead segue útil para saber a origem.

**Web**

- `montarFaixas` já dá preferência ao plano que vem do catálogo: a linha passa sozinha a `/criar?plano=ate50`. Incluir `ate50` no `PRICING_FALLBACK` e tirar a linha montada à mão, `OFERTA_HREF` e o texto do prazo.
- `Oferta.tsx`: sem `useCountdown` e sem o estado vencido. O botão usa `/criar?plano=<código>` ou o pagamento, se já houver evento. `active` deixa de bloquear a compra.
- `FunnelOfferBanner`: sai do painel.
- `wizard.tsx`: a ida direta ao Pix passa a depender de `?plano=ate50` e não do lead vivo. `claimFunnelOffer` continua sendo chamado, sem travar, só para ligar a origem ao evento.
- `OFFER_MINUTES` some da web. `Quiz.tsx` perde "vale por 30 minutos".
- JSON-LD da home ganha a oferta de 9.90.

**Edge Function** `funnel-lead` e `_shared/wa-funnel.ts`: a frase vira "Câmera para até 50 convidados por R$ 9,90 no Pix, pagamento único." Fora isso, o texto não muda.

**Ordem de publicação.** Migração, depois web, depois função. No intervalo nada quebra: a web de hoje já aceita `ate50` vindo do catálogo, e quem estiver com o relógio aberto paga o mesmo valor. A confirmação da migração no Supabase é do Mazinho.

## Testes

| Item | Unitário | Navegador |
|---|---|---|
| 1 | quatro textos da tabela; etiqueta com `revealed` e `guardada` | evento sem revelação de ponta a ponta |
| 2 | contagem 0, 1, muitas, sem pessoas | primeira foto até 450 px em 390 × 844 |
| 3 | guardada: nenhuma `<img>` e `usePhotoUrls` recebe lista vazia; denúncia vira próximo passo | sem rolagem lateral; `marca-movimento` 81 em 390 e, com o menu lateral, em 1440 |
| 4 | `nome-do-site`: vazio, 61 letras, navegador que bloqueia; assistente preenche e apaga | nome e câmera chegam a `/criar`; nada pedido fora do domínio |
| 5 | | nota visível em 360 × 740 e 390 × 844, sem cobrir o botão nem a câmera |
| 6 | feitos no PR 89 | régua troca o cartão |
| 7 | faixas, Oferta e assistente sem prazo | |
| 7, banco | pgTAP 43 (quatro planos) e 57 (compra com lead vencido; sem desconto no de 50; 150 e 300 iguais) | |

Testes de navegador que descrevem o 3D e mudam junto com o item 4:

- `marca-landing`: saem os do pedaço 3D (108, 132, 151, 167) e a parte 3D do 88. O 192 e o 211 passam a usar a seção nova.
- `marca-movimento` 60: "Próxima câmera" vira tocar na câmera. O voo continua sendo testado.
- `marca-bordas` 39: sai, porque não há mais 3D para economizar.

## Riscos

| Risco | Cuidado |
|---|---|
| Foto guardada aparecer no painel | não pedir a URL; teste que falha se houver `<img>` |
| Tirar o 3D, de que ele gostou em 22/12 | decisão dele; `git revert` do commit da fase 4 traz de volta |
| Nome de um evento aparecer em outro | vale só na aba e é apagado ao criar |
| Item 7 derrubar venda do plano de 150 | comparar 14 dias; voltar é `offer_only = true` e reverter a web |
| Cotação regravada a partir de versão antiga | partir da função lida em produção |
