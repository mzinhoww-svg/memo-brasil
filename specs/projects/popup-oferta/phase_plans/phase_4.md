---
status: complete
---

# Fase 4: Popup do painel quando o grátis enche

## Overview

O mesmo popup, no tipo `limite`, ao abrir o painel com o grátis cheio. O aviso que já existe no painel continua.

## Steps

1. `web/src/features/billing/PopupLimite.tsx`: recebe `eventId`, `quando`, `timezone`, `cameraStyle`, `category`; usa `useUpsell(eventId, "limite", quando)` e `PopupOferta`. "Quero 150" marca `aceitou`, "Quero 50" marca `ficou`; os dois abrem o checkout do plano com `router.replace`, porque a folha pôs uma entrada no histórico. X e Esc só fecham.
2. `web/src/app/painel/[id]/page.tsx`: monta `PopupLimite` com `quando` = plano carregado e grátis, convidados no limite, evento não encerrado, sem pedido aberto, checkout dentro do app.
3. `web/e2e/popup-oferta-painel.spec.ts`: painel real com o Supabase simulado.

## Tests

- `PopupLimite.test.tsx`: textos, os dois botões com o endereço e a marca certos, X marca `ficou` e não navega, `quando` falso não pergunta.
- Navegador: aparece com 10 de 10 e não com 9, abre cada checkout, voltar cai no painel sem popup, o pagamento de 50 não mostra outro popup.
