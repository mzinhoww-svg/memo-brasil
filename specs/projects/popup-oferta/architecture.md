---
status: complete
---

# Arquitetura

Base: `236d87b` (main em 23/12). Uma migração e `web/`. Nenhuma Edge Function. Cabe em um arquivo só, sem documentos por componente.

## Decisão: o servidor decide se mostra

| Caminho | A favor | Contra |
|---|---|---|
| Só na tela, guardando "já vi" no navegador | sem migração | repete em outro aparelho, não mede quem recusou, para desligar tem de publicar de novo |
| **Uma função no banco decide e devolve tudo (escolhido)** | uma vez por evento de verdade, liga e desliga no Master, mede, uma chamada só | uma migração, com a confirmação do Mazinho no Supabase |

Descartado também: parâmetro na URL para marcar a origem. `?utm_*` sobrescreveria o último toque (`lib/access/first-touch.ts`) e estragaria a atribuição da venda.

## Banco

Migração `<data>_popup_oferta.sql`.

**Tabela**

```sql
create table public.upsell_prompts (
  event_id  uuid not null references public.events on delete cascade,
  kind      text not null check (kind in ('antes_de_pagar', 'limite')),
  shown_at  timestamptz not null default now(),
  choice    text check (choice in ('aceitou', 'ficou')),
  chosen_at timestamptz,
  primary key (event_id, kind)
);
```

RLS ligada, sem policy, sem acesso para `anon` e `authenticated`. Só as funções leem e gravam. Não guarda dado pessoal.

**`upsell_open(p_event uuid, p_kind text) returns jsonb`** (`volatile`, `security definer`, `search_path = ''`, só `authenticated`). Nesta ordem:

1. `auth.uid()` nulo ou não `is_host(p_event)`: `MM004`. `p_kind` desconhecido: `MM005`.
2. Devolve `null` se: evento apagado; chave `popup_oferta` desligada e evento que não é de teste; já existe linha em `upsell_prompts` para o par; existe qualquer `payment_orders` do evento; `funnel_leads.guests <= 50` para o evento.
3. `payments_quote_internal` do plano de 50 (`funnel_offer_plan()`) e do `ate150`. Algum não `payable`: `null`.
4. `perform public.claim_welcome_offer(p_event)`, que já confere as 24 h, o plano grátis e o evento de teste, e não faz nada na segunda vez. Só aqui, para não criar presente nem agendar WhatsApp de quem não vai ver o popup.
5. Cota o `ate150` **de novo**, agora com o presente. Diferença menor ou igual a zero: `null`.
6. Devolve:

```json
{ "kind": "antes_de_pagar",
  "from": { "code": "ate50",  "amountCents": 990,  "maxGuests": 50,  "maxShots": 36 },
  "to":   { "code": "ate150", "amountCents": 1990, "listCents": 2990, "maxGuests": 150, "maxShots": 36 },
  "laterCents": 2000, "gift": true, "expiresAt": "2026-12-26T13:00:00Z" }
```

`listCents`, `gift` e `expiresAt` só vêm quando a cotação tem desconto. `laterCents` = preço cheio do 150 menos preço cheio do 50, que é o que `payments_quote_internal` cobra de quem já pagou o de 50. `gift` = `kind = 'boas_vindas'` e `limit_reached_at is null` em `upgrade_offer_active`.

`upsell_open` **não** marca como visto: se a página fechar antes de desenhar, a chance não se perde.

**`upsell_mark(p_event uuid, p_kind text, p_step text) returns void`**, mesma proteção. `visto` insere com `on conflict do nothing`. `aceitou` e `ficou` atualizam só se `choice is null`. A primeira escolha vale.

**Chave.** `popup_oferta` em `feature_flags`, **sem linha criada na migração** (sem linha = desligado, como `printed_album`). Liga e desliga pela `admin_set_feature_flag`, que já pede motivo e audita.

**Master.** `create or replace admin_config_overview`, a partir da definição **lida em produção** (`pg_get_functiondef`; no repositório, `20261111000510`), com duas adições: `flags.popup_oferta` e `popup: { shown, accepted, paidUp, paidAny }`. Conta 30 dias por `shown_at`, sem `is_test` e só com `metrics_counts_host`. Pago = `payment_orders.status = 'pago'`, `provider_env = 'production'`, `paid_at >= shown_at`; `paidUp` exige também `plan_code = 'ate150'`.

## Web

| Arquivo | O que faz |
|---|---|
| `features/billing/upsell.ts` (novo) | `openUpsell(eventId, kind)` e `markUpsell(eventId, kind, step)`. Valida o formato da resposta; resposta estranha, erro ou modo local = `null`. `markUpsell` nunca lança |
| `features/billing/upsell-copy.ts` (novo) | função pura `textosDoPopup(offer, tz)`: título, itens, preços, nota, botões. É onde ficam as regras de texto da spec |
| `features/billing/PopupOferta.tsx` (novo) | só desenha: recebe `textos`, `fotos`, `busy`, `onAccept`, `onStay`. Usa `Sheet` com `history` e `footer` |
| `features/billing/useUpsell.ts` (novo) | chama, aplica o limite de 2 s e a regra "não mexeu", marca `visto` ao montar o popup |
| `components/revela/Sheet.tsx` | duas props opcionais: `topo` (antes do `h2`) e `className` no painel. Sem elas, nada muda |
| `features/billing/ValidaPayCheckout.tsx` | props opcionais `onSwitchPlan` e `timezone`; monta o popup sobre `PagamentoResumo` |
| `app/painel/[id]/checkout-validapay/page.tsx` | `onSwitchPlan = (code) => router.replace(...)`, trocando só `plano` e mantendo o resto da query |
| `styles/telas.css` | `.popup-oferta`, só com tokens |
| `app/master/configuracoes/config.ts`, `revela/screens/MasterConfigRevisada.tsx` | a chave nova, seus textos de ligar e desligar, e a linha de números |
| `revela/screens/PopupOferta.tsx` e registro | prévia em `/dev/revela/Popup-oferta`, com `?caso=presente|cheio|limite`, para capturas e testes da marca |

**Quando chamar.** Em `ValidaPayCheckout`, depois da carga: `!loading && !loadFailed && config.enabled && order === null && step === "resumo" && planCode === "ate50" && onSwitchPlan`. A chamada não atrasa o resumo. "Mexeu" = qualquer `pointerdown` ou `keydown` no resumo antes da resposta, ou `busy`.

**Troca de plano, sem corrida com o histórico.** `Sheet` com `history` põe uma entrada no histórico e, 60 ms depois de fechar, chama `history.back()` se a entrada ainda for dela. Fechar a folha e chamar `router.replace` ao mesmo tempo pode desfazer a troca. Então, ao aceitar: `busy = true`, `markUpsell("aceitou")`, `onSwitchPlan("ate150")`, e a folha **só desmonta quando `planCode` muda**. Nessa hora o Next já escreveu o estado novo, sem `mmSheet`, e a folha não mexe em nada (`Sheet.tsx`, `settleEntry`). Se `planCode` não mudar em 8 s, libera os botões e mostra "Não deu para abrir. Tente de novo."

**Preço.** O popup mostra o valor do banco e não passa valor adiante. Com o `planCode` novo, o efeito de carga que já existe refaz `quote()`. `reserve` confere outra vez, e o checkout já pede nova confirmação se o valor mudou.

**Fotos.** `fotosDoEvento(cameraStyle, category)`: casamento usa `landing-casamento-{1..3}-480`, o resto usa `landing-aniversario-{1..3}-480`. `loading="lazy"`, tamanho declarado e `onError` que esconde a fileira.

## Popup do painel (fase 4)

- `upsell_open` ganha o ramo `limite`: origem do direito `gratis`, convidados (sem o anfitrião) maior ou igual a `max_guests`, evento não encerrado, sem pedido `criado` ou `pendente`. `from` é o de 50 e `to` é o de 150, e a resposta traz também `current: { maxGuests, maxShots }`, do plano grátis. Não chama `claim_welcome_offer`: a oferta de limite já é criada por `upgrade_offer_check`.
- O ramo `limite` entra na mesma migração da fase 2, para o Mazinho confirmar uma vez só no Supabase. A mesma chave `popup_oferta` liga os dois.
- Monta em `app/painel/[id]/page.tsx`, com `limitState(...) === "cheio"` e convidados no limite. Os botões são links para o checkout de cada plano. Quem sai do painel pelo botão de 50 não vê o popup de pagamento em seguida: em `upsell_open`, uma linha `limite` do mesmo evento também bloqueia `antes_de_pagar`.

## Testes

| Parte | Unitário (vitest) | Banco (pgTAP) | Navegador |
|---|---|---|---|
| Textos | presente, cheio, 20%, 15%, valor quebrado, poses diferentes, plano sem limite, fuso do evento | | |
| Popup | X, Esc, fundo e botão 2 marcam `ficou` uma vez; botão 1 marca `aceitou` e trava; foco inicial no X | | contraste, axe, 320, 390 e 1440, claro e escuro, menos movimento, letra a 200% |
| Checkout | não abre com pedido, falha, outro plano, resposta lenta ou depois de mexer; erro na consulta não muda o pagamento; aceitar troca para `ate150` e mostra o preço novo; fechar mantém 50 e não cota de novo | | aceitar, voltar e recarregar, com o Supabase simulado por `page.route` |
| Regras | | cada linha da tabela de condições; duas chamadas; outra pessoa recebe `MM004`; presente criado uma vez; `gift` falso após o limite; evento de teste com chave desligada; sem `anon` | |
| WhatsApp | | após pagar 50, `host_outbox_skip_reason` devolve `sem_oferta` | |
| Master | textos da chave e dos números, inclusive zero | números sem evento de teste e sem sandbox; `admin_config_overview` mantém tudo o que tinha | `master-responsivo` |

Arquivo de banco novo: `62_popup_oferta.test.sql`. Um teste existente em `ValidaPayCheckout.test.tsx` deve continuar passando sem mudança, porque sem `onSwitchPlan` nada acontece.

**O que os testes não cobrem:** iPhone e Android reais e um Pix real. Com a chave desligada, dá para ver no celular em um evento marcado como teste. Ali aparece a versão sem desconto, porque evento de teste não ganha presente.

## Riscos

| Risco | Cuidado |
|---|---|
| Atrapalhar quem ia pagar R$ 9,90 | uma vez, sem travar o pagamento, não abre depois de mexer; olhar "pagaram algum plano" |
| Vender 150 por R$ 19,90 a quem pagaria R$ 29,90 | é o presente que já existe para quem cria no grátis; não é desconto novo |
| Preço do popup diferente do cobrado | os dois vêm de `payments_quote_internal`; `reserve` confere |
| Mais gente recebe o WhatsApp do presente | só quem viu o popup, autorizou ofertas e não pagou; valem as regras de hoje |
| Regravar `admin_config_overview` a partir de versão velha | partir da função lida em produção; pgTAP compara as chaves antigas |

## Voltar atrás

Desligar a chave no Master tira o popup na hora, sem publicar nada. Para remover de vez: reverter o commit da web. A tabela e as funções podem ficar, porque ninguém as chama.
