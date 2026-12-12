-- Avisos do evento por WhatsApp: o anfitrião escolhe mandar o aviso (o mesmo do Agora) também pelo WhatsApp. ADITIVA.
--
-- Só vai para quem deu o ok (participant_whatsapp com opt-in e número) e não foi bloqueado. O anfitrião nunca vê números:
-- só a contagem. Usa a mesma fila (whatsapp_outbox), o mesmo worker e o mesmo teto por hora dos avisos de revelação.
--   * cada aviso é um `kind` próprio (aviso_<instante>) com o texto em `body`;
--   * agendado: o item só vence no horário escolhido (next_attempt_at);
--   * um aviso novo, ou apagar o aviso, cancela o que ainda não saiu do anterior (status 'revogado', erro 'cancelado').

alter table public.whatsapp_outbox drop constraint if exists whatsapp_outbox_kind_check;
alter table public.whatsapp_outbox add constraint whatsapp_outbox_kind_check check (kind ~ '^[a-z0-9_]{1,32}$');
alter table public.whatsapp_outbox add column body text check (body is null or char_length(body) between 1 and 300);

-- {optedIn, last?: {kind, total, sent, pending, failed, at}}: quantos receberiam e como foi o último aviso. Só o anfitrião.
create function public.whatsapp_notice_audience(p_event uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare k text;
begin
  if not public.is_host(p_event) then raise exception 'forbidden' using errcode = 'MM004'; end if;
  select o.kind into k from public.whatsapp_outbox o where o.event_id = p_event and o.kind like 'aviso\_%' order by o.created_at desc limit 1;
  return jsonb_build_object(
    'enabled', exists (select 1 from public.feature_flags where key = 'whatsapp_avisos' and enabled),
    'optedIn', (select count(*)::int from public.participant_whatsapp w join public.participants p on p.event_id = w.event_id and p.user_id = w.user_id
                where w.event_id = p_event and w.whatsapp_optin and w.whatsapp_phone is not null and p.blocked_at is null),
    'last', case when k is null then null else (
      select jsonb_build_object('kind', k, 'total', count(*)::int,
        'sent', count(*) filter (where status = 'enviado')::int,
        'pending', count(*) filter (where status = 'pendente')::int,
        'cancelled', count(*) filter (where status = 'revogado' and last_error = 'cancelado')::int,
        'at', min(next_attempt_at))
      from public.whatsapp_outbox where event_id = p_event and kind = k) end);
end $$;

-- cancela o que ainda não saiu dos avisos do anfitrião (pendente e nunca retirado pelo worker; o que já está em envio segue); devolve quantos
create function public.whatsapp_cancel_notices(p_event uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.is_host(p_event) then raise exception 'forbidden' using errcode = 'MM004'; end if;
  update public.whatsapp_outbox set status = 'revogado', last_error = 'cancelado', next_attempt_at = now()
  where event_id = p_event and kind like 'aviso\_%' and status = 'pendente' and attempts = 0;
  get diagnostics n = row_count;
  return n;
end $$;

-- enfileira o aviso para todos com opt-in; p_at nulo = agora. Devolve quantos vão receber.
create function public.whatsapp_send_notice(p_event uuid, p_text text, p_at timestamptz default null) returns int
language plpgsql security definer set search_path = '' as $$
declare
  t text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
  k text := 'aviso_' || to_char(clock_timestamp() at time zone 'UTC', 'YYYYMMDDHH24MISSUS');
  n int;
begin
  if not public.is_host(p_event) then raise exception 'forbidden' using errcode = 'MM004'; end if;
  if not exists (select 1 from public.feature_flags where key = 'whatsapp_avisos' and enabled) then raise exception 'disabled' using errcode = 'MM004'; end if;
  if char_length(t) not between 1 and 300 then raise exception 'invalid' using errcode = 'MM005'; end if;
  if p_at is not null and p_at > now() + interval '60 days' then raise exception 'invalid' using errcode = 'MM005'; end if;
  perform public.check_rate_limit('wa-aviso:' || p_event::text, 10, interval '1 hour');
  perform public.whatsapp_cancel_notices(p_event);
  insert into public.whatsapp_outbox (event_id, user_id, kind, body, next_attempt_at)
    select w.event_id, w.user_id, k, t, greatest(coalesce(p_at, now()), now())
    from public.participant_whatsapp w
    join public.participants p on p.event_id = w.event_id and p.user_id = w.user_id
    where w.event_id = p_event and w.whatsapp_optin and w.whatsapp_phone is not null and p.blocked_at is null;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.whatsapp_notice_audience(uuid), public.whatsapp_cancel_notices(uuid), public.whatsapp_send_notice(uuid, text, timestamptz) from public, anon;
grant execute on function public.whatsapp_notice_audience(uuid), public.whatsapp_cancel_notices(uuid), public.whatsapp_send_notice(uuid, text, timestamptz) to authenticated;

-- o worker passa a receber o texto do aviso (body); a assinatura de saída muda, então a função é recriada
drop function public.whatsapp_claim_batch(int, int);
create function public.whatsapp_claim_batch(p_limit int, p_hourly_cap int)
returns table (event_id uuid, user_id uuid, kind text, phone text, title text, code text, attempts int, body text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare room int;
begin
  update public.whatsapp_outbox o set status = 'revogado', last_error = 'sem opt-in', next_attempt_at = now()
  where o.status = 'pendente'
    and not exists (select 1 from public.participant_whatsapp w where w.event_id = o.event_id and w.user_id = o.user_id and w.whatsapp_optin and w.whatsapp_phone is not null);

  room := least(greatest(p_limit, 0), greatest(p_hourly_cap - (select count(*)::int from public.whatsapp_outbox where status = 'enviado' and sent_at > now() - interval '1 hour'), 0));
  if room = 0 then return; end if;

  return query
  with due as (
    select o.event_id, o.user_id, o.kind from public.whatsapp_outbox o
    where o.status = 'pendente' and o.next_attempt_at <= now()
    order by o.next_attempt_at, o.created_at, o.user_id
    limit room
    for update skip locked
  ), upd as (
    update public.whatsapp_outbox o set attempts = o.attempts + 1, next_attempt_at = now() + interval '10 minutes'
    from due where o.event_id = due.event_id and o.user_id = due.user_id and o.kind = due.kind
    returning o.event_id, o.user_id, o.kind, o.attempts, o.body
  )
  select upd.event_id, upd.user_id, upd.kind, w.whatsapp_phone, e.title, e.code, upd.attempts, upd.body
  from upd
  join public.participant_whatsapp w on w.event_id = upd.event_id and w.user_id = upd.user_id
  join public.events e on e.id = upd.event_id;
end $$;
revoke all on function public.whatsapp_claim_batch(int, int) from public, anon, authenticated;
grant execute on function public.whatsapp_claim_batch(int, int) to service_role;
