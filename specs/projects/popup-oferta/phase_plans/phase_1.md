---
status: complete
---

# Fase 1: O popup desenhado

## Overview

Textos, tipo da oferta e desenho do popup, com prévia em `/dev/revela/Popup-oferta`. Nada é ligado ao pagamento, ao Master nem ao painel: nenhum cliente vê.

## Steps

1. `web/src/features/billing/types.ts`: `UpsellOffer`, no formato da resposta de `upsell_open` (architecture, Banco). O tipo `limite` traz também `current: { maxGuests, maxShots }`.
2. `web/src/features/billing/upsell-copy.ts`: `textosDoPopup(offer, tz): TextosDoPopup` (balão, mascote, título, itens, preços, nota, botões) e `fotosDoEvento(cameraStyle, category): string[]`. Puro, sem preço escrito no código.
3. `web/src/components/revela/Sheet.tsx`: props opcionais `topo?: ReactNode` (antes do `h2`) e `className?: string` (no painel). Sem elas, o HTML é o de hoje.
4. `web/src/features/billing/PopupOferta.tsx`: só desenha. Props `textos`, `fotos`, `busy?`, `error?`, `onAccept`, `onStay` e `onSecondary?` (no painel o botão 2 leva ao plano de 50, e X só fecha; sem ela, o botão 2 é `onStay`).
5. `web/src/styles/telas.css`: `.popup-oferta`, só com tokens e medidas de `ui_design.md`.
6. `web/src/revela/screens/PopupOferta.tsx`, `index.ts` e `registry.ts`: prévia sobre o resumo do pagamento ou o painel. `/dev/revela/[screen]/page.tsx` repassa `?caso=presente|cheio|limite`.
7. `web/e2e/marca/telas.ts`: os três casos entram na matriz de contraste, layout e capturas; `superficie.test.ts` passa a comparar as telas sem os casos extras.

## Tests

- `upsell-copy.test.ts`: presente, cheio, 20%, 15%, valor quebrado, poses diferentes, poses sem limite, fuso do evento, aumentar depois não mais caro, limite com desconto, com presente e sem desconto, fotos por câmera e tipo.
- `PopupOferta.test.tsx`: foco inicial no X; X, Esc, fundo e botão 2 chamam `onStay` uma vez; botão 1 chama `onAccept`; ocupado trava tudo e não fecha; botão 2 próprio no painel; foto que falha esconde a fileira; preço antigo lido por extenso; erro anunciado.
- `Sheet.test.tsx`: `topo` antes do título e `className` no painel; sem elas, nada muda.
- `e2e/marca-layout-popup.spec.ts`: axe claro e escuro; botões à vista em tela baixa; com menos movimento o popup já está no lugar.
- Matriz da marca: contraste, corte, alvo de 44 px, 320 a 1440 px e letra a 200% nos três casos.
