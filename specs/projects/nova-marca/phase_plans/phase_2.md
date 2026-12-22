---
status: complete
---

# Fase 2: Componentes compartilhados, sem grão e sem marrom

## O que faz

Dá aos componentes comuns o desenho da marca (sólido, em pílula, com visto) e tira o que sobrou do desenho antigo: grão, tons marrons avulsos, brilho de LED, vidro e degradê de enfeite. Ao fim, a matriz de telas passa no medidor de contraste e no de encaixe com letra normal, e os dois medidores entram no CI.

## Passos

1. **Remoções por roteiro**: as camadas `className="grain"` das telas, a de `ScreenFoot` e as regras; os `--k-*` de `tokens.css`, cada uso trocado por token de significado. Regras sem uso que só carregavam cor antiga saem junto.
2. **Base** (`revela.css`, `revela2.css`, `globals.css`): foco de 3 px; botão em pílula com contorno; `rv-btn--paper` vira o secundário; destrutivo com ícone; campo e `.otp` com `--contorno`; grupo e cartão em `--cartao`, um token de contexto que vale superfície 1 no fundo e superfície 2 dentro da folha.
3. **Seleção**: um único visto (`--visto`, máscara) para opção, ficha, segmento, plano, forma de pagamento, embalagem, comparação e chave, além da inversão.
4. **Carimbo**: `.rv-stamp` vira texto comum fora da foto; mono âmbar com brilho só dentro de foto e visor. Contador e contagem regressiva em M PLUS 2 sobre superfície 2.
5. **Folha e abas**: `.sheet-scr` por token; `.sheet-body` sem margem que cubra a barra de ação; abas sólidas com linha de 1 px, sem `backdrop-filter`.
6. **Encaixe**: `.safe` rola quando o conteúdo passa da altura; linhas quebram em vez de cortar; alturas fixas viram mínimas; filtros da edição alcançáveis; símbolo e palavra do `Logo` crescem juntos.
7. **Texto em caixa alta** das telas do app vira frase normal.
8. **Master**: regras de compatibilidade só para `.dsk` e `.mmodal`, conferidas por comparação de capturas antes e depois.
9. **Medidor**: `COBERTOS` guarda quem cobre; `marca-*` entra em `ci.yml`.

Fora daqui: corpo da câmera em grafite e textos de "laboratório" (fase 3), detalhes do painel e do assistente (fase 4), abertura da landing (fase 5).

## Testes

- `marca-contraste.spec.ts` e `marca-layout.spec.ts`: a matriz inteira; exceção só com fase dona escrita.
- `marca-layout.spec.ts`: um controle coberto por outro elemento que não o esperado falha.
- `tokens-proibidos.test.ts`: `--k-` zera; degradê e `--champanhe` baixam; passa a contar grão, vidro e caixa alta fora do Master.
- `Logo` em `components.test.tsx`: símbolo e palavra na mesma unidade relativa.
- `revela-a11y`, `sheet-layout`, `consent`, `wizard`, `flows`: sem afrouxar.
