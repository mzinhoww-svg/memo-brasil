---
status: complete
---

# Phase 2: Banco do popup de oferta

## Overview

O banco decide se o popup aparece, devolve todos os números e guarda o que a pessoa escolheu. Uma migração aditiva, com os dois
popups (`antes_de_pagar` e `limite`), e os números do Master. Nada é aplicado em projeto hospedado.

## Steps

1. `supabase/migrations/20261223000200_popup_oferta.sql`
   - Tabela `upsell_prompts` (architecture, Banco), RLS ligada, sem policy e sem acesso de cliente.
   - `upsell_open(p_event uuid, p_kind text) returns jsonb`, `volatile security definer`, `search_path = ''`, só `authenticated`:
     acesso (`MM004`), tipo (`MM005`), chave ou evento de teste, já visto, condições de cada tipo, cotações, presente, cotação final.
     - `antes_de_pagar`: trava o evento, sem pedido de nenhum tipo, sem quiz de até 50, sem linha `limite`.
     - `limite`: direito `gratis`, convidados sem o anfitrião no máximo do plano, sem pedido `criado` ou `pendente`.
     - O presente nasce dentro de um bloco que é desfeito se, depois dele, não sobrar diferença a oferecer.
   - `upsell_mark(p_event uuid, p_kind text, p_step text) returns void`, mesma proteção; a primeira escolha vale.
   - `admin_config_overview()` a partir de `20261111000510`, com `flags.popup_oferta` e `popup {shown, accepted, paidUp, paidAny}`.
2. `supabase/tests/database/62_popup_oferta.test.sql`.
3. Aplicar só no banco local e rodar a suíte inteira de pgTAP.

## Tests

- Privilégios: tabela fechada; funções sem `anon`; outra pessoa, sem sessão e evento apagado recebem `MM004`; tipo ou passo inválido, `MM005`.
- Condições: chave desligada; evento de teste com a chave desligada; pedido em qualquer estado; quiz de até 50, acima de 50 e sem número; plano inativo; ambiente desligado; festa encerrada; 150 mais barato ou igual; já visto; linha `limite` bloqueia.
- Presente: resposta exata; criado uma vez, com um WhatsApp; nenhum presente nem WhatsApp quando a resposta é `null`; desfeito se a diferença some; fora das 24 h, preço cheio; 15% do próximo evento e oferta do limite com `gift` falso.
- Preço: `laterCents` e valores iguais aos de `payments_quote`, inclusive depois de pagar o de 50.
- Limite: 9 de 10 não, 10 de 10 sim, anfitrião não conta, pedido aberto bloqueia, pedido expirado não, pago não, sem oferta sai preço cheio, `current`.
- Marcas: visto não repete nem muda a hora; a primeira escolha vale; escolha que chega antes do visto não se perde.
- WhatsApp: depois de pagar o de 50, `host_outbox_skip_reason` devolve `sem_oferta`.
- Master: chaves antigas mantidas; zero sem dados; teste, equipe, sandbox, mais de 30 dias e pago antes de ver ficam fora; evento com os dois popups conta um pagamento.
