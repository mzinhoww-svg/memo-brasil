---
status: complete
---

# Fundação: tokens, letras, tema e símbolo

## Escopo

`styles/tokens.css`, `app/layout.tsx`, `app/manifest.ts`, layouts de rota, `components/revela/Logo.tsx`, `Superficie.tsx`, `Simbolo.tsx` e testes de estilo. Não desenha tela.

## Troca de valores

| Token atual | Escuro novo | Claro novo |
|---|---|---|
| `--bg` | `#0B0C0F` | `#ECEEF1` |
| `--surface-1` | `#1A1C21` | `#FFFFFF` |
| `--surface-2` | `#2A2D34` | `#ECEEF1` |
| `--surface-3` | `#3A3E47` | `#DDE0E6` |
| `--line` | `#2A2D34` | `#DDE0E6` |
| `--ink` | `#FFFFFF` | `#0B0C0F` |
| `--ink-muted` | `#C9CCD3` | `#4A4F59` |
| `--ink-faint` | `#9A9FAA` | `#5B606B` |
| `--danger` | `#FF8095` | `#B4123C` |
| `--success` | `#5BD6A0` | `#0F6B45` |
| `--focus` | `#4CC4E8` | `#00617D` |
| `--paper` / `--on-paper` | `#FFFFFF` / `#0B0C0F` | iguais |

## Tokens novos

| Token | Escuro | Claro |
|---|---|---|
| `--acao` / `--sobre-acao` | `#FFFFFF` / `#0B0C0F` | `#0B0C0F` / `#FFFFFF` |
| `--acao-suave` | `#2A2D34` | `#DDE0E6` |
| `--selecao` / `--sobre-selecao` | igual a ação | igual a ação |
| `--contorno` | `#6E7480` | `#7E8491` |
| `--guardado` / `--guardado-texto` | `#00A4D1` / `#4CC4E8` | `#00A4D1` / `#00617D` |
| `--revelado` / `--revelado-texto` | `#FF5B2E` / `#FF8A66` | `#FF5B2E` / `#B2320C` |
| `--sobre-fase` | `#0B0C0F` | `#0B0C0F` |

`--fase` e `--fase-texto` valem "guardada" quando não há `data-fase`. Não mudam: `--carimbo`, `--wrap-*`, `--space-*`, `--radius-*`, `--size-*`.

## Para onde vai cada `--revela`

| Destino | Seletores |
|---|---|
| ação | `.rv-btn--primario`, `.rv-btn--cta`, `.rv-btn--primary`, `.kb .ok`, `::selection` |
| seleção | `.rv-chip`, `.rv-opt`, `.rvl-tab`, `.rvl-wrap`, `.rvl-toggle--on`, `.rvl-plan--on`, `.rvl-choice--on`, `.rv-film__opt--on`, `.rv-check`, `.rv-wrap--on`, `.rv-choice--on`, `.rv-toggle--on`, `.rv-tab--on`, `.rv-tabbar-item`, `.rv-plan--on`, `.occ--on`, `.occ-check`, `.cal__g .on`, `.cmp.on`, `.paym.on`, `.radio.on`, `.cbx`, `.pick`, `.reacbar button.on`, `.pplan.on` |
| progresso | `.rv-progress-fill`, `.rvl-steps i.on`, `.rv-steps i.on`, `.meter i`, `.gauge`, `.bars i.on`, `.prog s`, `.hbar`, `.openbar` (sem degradê), `.spinner`, `.dotsload` |
| foco e cursor | `.rv-field-input:focus`, `.rv-inrow`, `.rv-field--focus`, `.otp span.on`, `.mfield--on`, todo `:focus-visible` |
| fase | `.pr-hero`, `.mom.on i`, `.tl-p.on i`, bloco principal em `painel-fases.css` |
| fase (obturador) | `.rv-shutter`, `.shutter i`, `.cv-shutter`, `.rv-tab-cam__btn` |
| novidade (revelado) | `.rv-live-dot`, `.story.on .avatar`, `.rv-count` |
| só Master | `.prow.changed`, `.wrow-on`, `admin.css`, `master-mongarde.css`: `--revelado`, sem outra mudança |

Botão "Revelar agora": classe nova `rv-btn--revelar`, com `--revelado` e `--sobre-fase`.

## Símbolo

```tsx
export function Simbolo(props: { tamanho?: number; cor?: "marca" | "tinta" | "atual"; titulo?: string }): JSX.Element;
```

Sem `titulo`, sai com `aria-hidden`. Substitui o desenho antigo, repetido em 20 arquivos de `src` (caminho que começa com `M14 34.5a18`). `Logo` passa a compor `Simbolo` e a palavra "revela" em Dela. O link da home mantém o nome "Revela, início", com pelo menos 40 px de altura e 130 px de largura.

## Letras

- Dela: `next/font/local` com o arquivo latino, `preload: true`, variável `--font-dela`. O latino estendido entra por `@font-face` com `unicode-range`.
- M PLUS 2: variável, `preload: false`, mesmas duas faixas.
- Saem `gloock` e `schibsted-grotesk`. Ficam `share-tech-mono` (carimbo) e `plus-jakarta-sans`, usada só pelo Master em `master-kit.tsx`.

## Testes

- `tokens-paridade.test.ts`: os dois blocos claros são iguais; todo token do escuro existe no claro.
- `tokens-contraste.test.ts`: calcula os pares de texto e superfície da tabela, com as duas exceções escritas.
- `tokens-proibidos.test.ts`: lista que só diminui. Na fase 7, zero `--revela`, `--k-`, `--champanhe` e degradê fora da lista permitida.
- `superficie.test.ts`: todo `page.tsx` fora de `/dev`, `/master` e `/offline` herda exatamente uma superfície.
- `no-hex.test.ts`: segue valendo; `layout.tsx` e `manifest.ts` espelham os valores novos.
