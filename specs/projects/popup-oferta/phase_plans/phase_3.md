---
status: complete
---

# Fase 3: No pagamento e no Master

## Overview

Liga o popup à tela de pagamento do plano de 50 e dá ao Master a chave e os números. Sem a migração, ou com a chave desligada, o pagamento e o Master ficam como hoje.

## Steps

1. `web/src/features/billing/upsell.ts`: `openUpsell(eventId, kind): Promise<UpsellOffer | null>` (erro, formato estranho ou modo local = `null`) e `markUpsell(eventId, kind, step): void` (nunca lança, ninguém espera por ela).
2. `web/src/features/billing/useUpsell.ts`: `useUpsell(eventId, kind, when)` devolve `{ offer, busy, error, stay, go }`.
   - Uma pergunta por montagem, também com StrictMode; toque, tecla, 2 s, outra folha aberta ou `when` falso descartam a resposta sem marcar.
   - `visto` uma vez, ao mostrar. Uma escolha só. `go(step, navigate)` trava, marca, navega e libera com erro depois de 8 s.
   - O que já apareceu nesta visita não é perguntado de novo (voltar do 150 para o 50).
3. `ValidaPayCheckout.tsx`: props opcionais `onSwitchPlan`, `timezone`, `category`. O componente é remontado por plano (`key`), então valor, erro e chave de idempotência do plano anterior não passam para o novo.
4. `checkout-validapay/page.tsx`: `onSwitchPlan` troca só `plano` na URL, com `router.replace`.
5. `master/configuracoes/config.ts`, `MasterConfigRevisada.tsx`: chave `popup_oferta`, textos de ligar e desligar, linha de números (`popupText`), tolerantes à resposta antiga.
6. `web/e2e/popup/supabase-falso.ts`, `web/e2e/popup-oferta-pagamento.spec.ts`, `web/playwright.popup.config.ts`: a tela de pagamento real com o Supabase simulado por `page.route`.

## Tests

- `upsell.test.ts`: resposta boa com e sem desconto; cada campo estranho, erro, exceção e modo local viram `null`; `markUpsell` manda e não lança.
- `useUpsell.test.tsx`: StrictMode pergunta e marca uma vez; toque, tecla, 2 s, folha aberta e `when` falso descartam sem marcar; uma escolha só; 8 s liberam com aviso; não pergunta de novo o que já mostrou.
- `ValidaPayCheckout.popup.test.tsx`: não pergunta com pedido, cotação que falha, checkout desligado, outro plano ou sem `onSwitchPlan`; erro na consulta não muda o pagamento; aceitar trava, troca e mostra a cotação nova com outra chave de idempotência; fechar mantém 50 e não cota de novo.
- `config.test.ts` e `ConfigPanel.test.tsx`: textos dos números (zero, um, vários), resposta antiga, chave ligada e desligada.
- Navegador: aceitar, voltar, recarregar, fechar pelo voltar, consulta que falha.
