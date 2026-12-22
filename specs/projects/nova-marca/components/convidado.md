---
status: complete
---

# Convidado

## Escopo

`revela/convidado/*`, `revela-guest.css`, `revela-moments.css`, `features/reveal/*`, `lib/motion/*`, telas `Convidado*`, `Camera*` e `Feed*`. Sempre escuro.

## Fase

`isRevealed()` em `domain/event.ts` já responde se o evento revelou. O `EventTheme`, que hoje grava `data-wrap`, passa a receber `fase` e grava `data-fase` no mesmo elemento. Quando a revelação chega com a tela aberta, a troca acontece ao fim da animação, não antes.

## Mudanças

| Arquivo | Mudança |
|---|---|
| `CvShell` | barra sólida, obturador azul, `Simbolo` no cabeçalho |
| `CvFesta` | etiqueta de fase e contagem; "NO LABORATÓRIO" vira "No filme" |
| `CvFotos` | foto guardada: quadro azul liso com cadeado e "Guardada, abre às 23h" |
| `CvFotoAberta`, `CvPrint` | moldura branca fria no lugar do creme |
| `CvVoce`, `CvSheet` | listas em superfície 1; ações destrutivas no fim |
| `CvSkeleton` | mesmas medidas, cores novas |
| câmera | corpo grafite; prévia, fila e contagem sem mudança de lógica |
| `RevealTransition`, `RevealIntro` | sequência de 1,6 s da seção 5 do desenho |
| `revela-motion.ts` | confete azul, laranja e papel |
| `ConvidadoLaboratorio` | textos "filme"; nome do arquivo fica |

Nunca renderizar a foto guardada, nem borrada, nem invertida, nem no atributo de imagem. O servidor continua sem entregar a URL antes da hora.

## Movimento

Manter o controle de repetição que a revelação já tem hoje; não criar um segundo. Com movimento reduzido: 200 ms de opacidade.

## Testes

- Existentes: `camera-fila`, `feed-*`, `reveal`, `reveal-visual`, `motion-*`, `minhas-rolagem`, `consent`, `convite`.
- Texto a trocar nos testes: "Foi para o laboratório" (17), "NO LABORATÓRIO" (12) e "Suas 5 fotos estão no laboratório" (1).
- `marca-guardada.spec.ts` (novo): antes da revelação, nenhuma requisição de imagem do álbum e nenhum `<img>` nos quadros guardados.
- `marca-fase.spec.ts` (novo): `data-fase` e etiqueta antes e depois; anúncio em `aria-live`.
