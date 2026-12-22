---
status: complete
---

# Fase 1: Fundação

## O que faz

Troca os valores, as letras e o símbolo no app inteiro e separa os três significados que `--revela` carregava. Ao fim, nenhuma ação comum é laranja, o site é claro, o anfitrião segue o aparelho e o convidado continua escuro. As telas ainda não estão prontas: as quebras conhecidas são da fase 2.

## Passos

1. **Tokens** (`styles/tokens.css`): escuro em `:root`; claro em `html:has([data-superficie="site"])` e, dentro de `@media not (prefers-color-scheme: dark)`, em `html:has([data-superficie="anfitriao"])`. O que não muda com o tema fica num bloco próprio. Entram `--acao*`, `--selecao*`, `--contorno`, `--guardado*`, `--revelado*`, `--fase*`; `--revela*` vira apelido de `--acao*`. Sai `data-theme` do `<html>`.
2. **Migração de `--revela*`** nos CSS e telas, pela tabela de `components/tokens.md`. Saem os brilhos e tons laranja avulsos dos mesmos seletores. Classe `rv-btn--revelar`, usada em "Revelar agora" do painel.
3. **Master**: os dois blocos `.dsk` ganham os tokens novos com o laranja `#FF5B2E` como acento, para o console continuar igual.
4. **Letras**: `@fontsource/dela-gothic-one` e `@fontsource-variable/m-plus-2`. Latino por `next/font/local` (`--font-dela` com `preload`, `--font-mplus` sem); latino estendido por `@font-face` com `unicode-range`. Número pequeno, preço, inicial e campo deixam a letra de título e usam a de texto. Saem `gloock` e `schibsted-grotesk`.
5. **Símbolo**: `Simbolo({ tamanho?, cor?: "marca" | "tinta" | "atual", titulo? })`; troca o desenho antigo nos 20 arquivos. `Logo` passa a ser símbolo + "revela".
6. **Superfície**: `Superficie({ tipo, children })`, um `layout.tsx` por segmento, `viewport` por superfície em `lib/barra-sistema.ts`. As telas de `/dev/revela` usam a superfície da rota real.

## Testes

- `tokens-paridade.test.ts`: os dois blocos claros são iguais; o claro tem todo token do escuro.
- `tokens-contraste.test.ts`: texto sobre cada superfície, par de ação e tinta sobre fase; só as duas exceções escritas ficam abaixo.
- `tokens-proibidos.test.ts`: conta `--revela`, `--k-`, `--champanhe` e degradê por arquivo; o número só diminui.
- `superficie.test.ts`: cada `page.tsx` fora de `/dev`, `/master` e `/offline` herda uma superfície, a da especificação; a cor da barra do sistema é o `--bg` dela.
- `Simbolo.test.tsx`: sem título some para leitor de tela; com título vira imagem com nome.
- `components.test.tsx` (Logo) e `flows.spec.ts` (tema): passam a cobrar a regra nova.
