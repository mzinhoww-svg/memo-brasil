---
status: complete
---

# Arquitetura

Base: main em `249a81a` mais o PR 93. Uma migração, `web/`, nenhuma Edge Function.

## Data

`EventInput` ganha `startAt?: number`. Em `createEvent`:

```ts
const startAt = Math.max(input.startAt ?? now, now);
// durationHours passa a ser (fim - startAt); endMs = startAt + durationHours
```

`wizard.create()` calcula `startAt = max(w.startMs, agora)` e `durationHours = (w.endMs - startAt) / hora`. O fim não muda. A duração fica sempre em até 24 horas, longe do limite de 720 do banco, e o defeito dos 30 dias some **sem migração**. O banco já aceita começo até 400 dias depois da criação (`20261117000200`).

O que já depende do começo e passa a funcionar: `PainelLembrete`, fase "preparar" do painel, `inviteMessage`, `/eventos`, agenda `ativ_3d` e `ativ_vespera` (`host_outbox_schedule_event`, que reage também a mudança de data).

O que precisa de cuidado:

| Ponto | Regra nova |
|---|---|
| `setEndIn` | antes do começo, as horas contam a partir do começo da festa (`endBase`). Contar de agora daria duração negativa |
| `endEventNow` antes do começo | continua valendo: `event_end` devolve o menor instante |
| Entrar e fotografar antes | o banco só confere o fim; não muda |
| Retrospectiva e feed | foto anterior ao começo não pode sumir nem quebrar a linha do tempo |
| Contagem "ao vivo" do Master | já exige `start_at <= now()` |

`updateSchedule(repos, eventId, { startAt, endAt }, now)` grava começo e duração juntos pelo `mutateEvent`, com `syncRevealWithEnd`.

Eventos antigos não são corrigidos em massa: a data verdadeira não foi guardada.

## Passos do funil

`access_hits` não guarda o evento, de propósito. Os passos vão em tabela própria, sem dado pessoal:

```sql
create table public.event_steps (
  event_id uuid not null references public.events on delete cascade,
  step     text not null check (step in ('convite_enviado', 'plano_visto', 'pagamento_aberto')),
  first_at timestamptz not null default now(),
  primary key (event_id, step)
);
```

- RLS ligada, sem policy, sem acesso direto.
- `event_step_mark(p_event uuid, p_step text) returns void`: `security definer`, `search_path = ''`, só `authenticated`, exige `is_host`. Passo desconhecido: `MM005`. `on conflict do nothing`.
- No cliente, `markStep()` nunca espera nem mostra erro. Sem a migração, a tela segue normal.
- Convidados, limite e pagamento **não** são marcados: saem de `participants` e `payment_orders`.

`admin_event_funnel(p_weeks int)`: mesmos filtros de `admin_conversion_weekly` (`metrics_counts_host`, sem teste, sem apagado), só `is_platform_staff`. Função nova, para não mexer na lida pelo bot. Antes da publicação, "convite", "plano" e "pagamento" aparecem como "sem dado", não como zero: a função devolve `measuredSince`.

## Texto do pagamento

`paymentMethods(cardEnabled)` vira a fonte única ("Pix" ou "Pix ou cartão"). Telas com pagamento usam `config.publicId`, que já diz se há cartão. Páginas públicas usam só "Pix": elas são geradas sem consultar o banco, e prometer de menos não engana ninguém.

## Riscos

| Risco | Proteção |
|---|---|
| Anfitrião escolhe a data errada | fase 4 permite corrigir; publicar a 4 junto com a 2 |
| Lembretes por WhatsApp começam a sair de verdade | só para quem autorizou, pela fila e no ritmo atuais; `regua.<kind>` desliga cada um |
| Pergunta de data derruba criações | comparar `/criar` com `/criar/pronto`: hoje 83 e 34 visitantes |
