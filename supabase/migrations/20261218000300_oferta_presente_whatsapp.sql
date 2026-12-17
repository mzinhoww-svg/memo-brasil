-- Régua de ofertas, texto 1 (aprovado pelo operador em 16/12/2026: "ok para o texto de oferta da regua"):
-- quem fica no grátis e ganha o presente de boas-vindas recebe UM WhatsApp de oferta 10 min depois, com o preço do presente.
--
-- Só sai se TUDO valer na hora do envio:
--   * a pessoa marcou "Quero receber ofertas" (user_contact_phone.marketing_optin) e tem os avisos do WhatsApp ligados;
--   * o presente ainda vale (não pagou, não venceu, não virou oferta de limite) e falta pelo menos 2 h para vencer;
--   * nenhuma outra mensagem de OFERTA foi para ela nos últimos 3 dias;
--   * das 9h às 20h no horário de Brasília (fora disso, espera a próxima manhã).
-- Ritmo: a mesma fila do anfitrião, a mesma vaga única de 60 a 90 s e a espera de 3 a 5,5 s (whatsapp-dispatch). Avisos de serviço
-- passam na frente de oferta.

-- ---------------------------------------------------------------- janela de oferta (9h às 20h em Brasília)
-- null = pode enviar agora; senão, o próximo início da janela (9h de Brasília)
create function public.offer_window_next(p_at timestamptz) returns timestamptz
language sql stable set search_path = '' as $$
  select case
    when extract(hour from p_at at time zone 'America/Sao_Paulo') between 9 and 19 then null
    when extract(hour from p_at at time zone 'America/Sao_Paulo') < 9
      then (date_trunc('day', p_at at time zone 'America/Sao_Paulo') + interval '9 hours') at time zone 'America/Sao_Paulo'
    else (date_trunc('day', p_at at time zone 'America/Sao_Paulo') + interval '1 day 9 hours') at time zone 'America/Sao_Paulo'
  end
$$;
revoke all on function public.offer_window_next(timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------- presente: agenda o WhatsApp de oferta (uma vez por evento)
create or replace function public.claim_welcome_offer(p_event uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.events; offer public.upgrade_offers; pl public.plans; amount int; new_id uuid;
begin
  if auth.uid() is null or not public.is_host(p_event) then raise exception 'forbidden' using errcode = 'MM004'; end if;
  select * into e from public.events where id = p_event and deleted_at is null;
  if e.id is null or e.is_test then return null; end if;
  if e.created_at < now() - interval '24 hours' then return null; end if;
  if now() >= public.event_end(e.start_at, e.duration_hours, e.ended_at) then return null; end if;
  if (select source from public.effective_entitlement(p_event)) <> 'gratis' then return null; end if;
  insert into public.upgrade_offers (event_id, kind, percent, expires_at)
  values (p_event, 'boas_vindas', 20, least(now() + interval '72 hours', public.event_end(e.start_at, e.duration_hours, e.ended_at)))
  on conflict (event_id) do nothing
  returning id into new_id;
  if new_id is not null then
    -- as regras (autorização de ofertas, janela, 1 a cada 3 dias) são conferidas na hora de enviar
    insert into public.host_outbox (user_id, event_id, kind, send_after) values (e.host_id, p_event, 'oferta_presente', now() + interval '10 minutes')
    on conflict do nothing;
  end if;
  offer := public.upgrade_offer_active(p_event);
  if offer.id is null then return null; end if;
  select * into pl from public.plans where code = 'ate150';
  amount := public.offer_amount(offer, pl, pl.price_cents, 0);
  return jsonb_build_object('percent', public.offer_pct(pl.price_cents, amount), 'expiresAt', offer.expires_at, 'kind', offer.kind,
    'planCode', 'ate150', 'listCents', pl.price_cents, 'amountCents', amount);
end $$;
revoke all on function public.claim_welcome_offer(uuid) from public, anon;
grant execute on function public.claim_welcome_offer(uuid) to authenticated;

-- ---------------------------------------------------------------- quem pode receber
create or replace function public.host_outbox_skip_reason(p_id bigint) returns text
language plpgsql stable security definer set search_path = '' as $$
declare o public.host_outbox; po public.payment_orders; e public.events; optin boolean; offer public.upgrade_offers;
begin
  select * into o from public.host_outbox where id = p_id;
  select * into e from public.events where id = o.event_id;
  if o.order_id is not null then
    select * into po from public.payment_orders where id = o.order_id;
    if po.status = 'pago' then return 'pago'; end if;
  end if;
  if coalesce(e.is_test, false) or coalesce((select p.is_test from public.profiles p where p.id = o.user_id), false)
     or exists (select 1 from public.platform_roles r where r.user_id = o.user_id and r.revoked_at is null) then
    return 'teste';
  end if;
  if e.deleted_at is not null then return 'evento_apagado'; end if;
  if e.start_at + coalesce(e.duration_hours, 6) * interval '1 hour' < now() then return 'evento_passou'; end if;
  optin := exists (select 1 from public.host_whatsapp w where w.user_id = o.user_id and w.whatsapp_optin and w.whatsapp_phone is not null);

  if o.kind = 'oferta_presente' then
    offer := public.upgrade_offer_active(e.id);
    if offer.id is null or offer.kind <> 'boas_vindas' or offer.limit_reached_at is not null then return 'sem_oferta'; end if;
    if offer.expires_at < now() + interval '2 hours' then return 'pouco_tempo'; end if;
    if not exists (select 1 from public.user_contact_phone c where c.user_id = o.user_id and c.marketing_optin) then return 'sem_autorizacao'; end if;
    if exists (select 1 from public.host_outbox x where x.user_id = o.user_id and x.id <> o.id and x.kind like 'oferta\_%'
               and x.status = 'enviado' and x.sent_at > now() - interval '3 days') then
      return 'oferta_recente';
    end if;
    if not optin then return 'aguarda_optin'; end if; -- segue na fila enquanto o presente vale
    if public.offer_window_next(now()) is not null then return 'fora_do_horario'; end if;
    return null;
  elsif o.kind = 'ativ_dia_seguinte' then
    return 'substituido';
  elsif o.kind = 'ativ_limite' then
    if (public.upgrade_offer_active(e.id)).id is null then return 'sem_oferta'; end if;
  elsif o.kind = 'ativ_criado' then
    if o.send_after < now() - interval '24 hours' then return 'atrasado'; end if;
    if not optin then return 'aguarda_optin'; end if;
    return null;
  elsif o.order_id is not null and exists (
       select 1 from public.payment_orders x
       where x.event_id = o.event_id and x.provider_env = 'production' and x.id <> po.id and x.created_at > po.created_at) then
    return 'pedido_novo';
  end if;
  if o.send_after < now() - interval '6 hours' then return 'atrasado'; end if;
  if not optin then return 'sem_optin'; end if;
  return null;
end $$;
revoke all on function public.host_outbox_skip_reason(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------- retirada: oferta espera a janela e vai depois dos avisos;
-- devolve também o prazo e os valores da oferta (o texto mostra o preço e até quando vale)
drop function public.host_claim_batch(int, int);
create function public.host_claim_batch(p_limit int, p_hourly_cap int)
returns table (id bigint, kind text, phone text, host_name text, event_id uuid, event_title text, event_code text, plan_code text, attempts int,
               offer_expires_at timestamptz, offer_amount_cents int, offer_list_cents int)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare room int; r record; why text;
begin
  if not exists (select 1 from public.feature_flags where key = 'whatsapp_avisos' and enabled) then return; end if;
  for r in select o.id from public.host_outbox o where o.status = 'pendente' and o.send_after <= now() and o.next_attempt_at <= now() loop
    why := public.host_outbox_skip_reason(r.id);
    if why = 'aguarda_optin' then
      update public.host_outbox set next_attempt_at = now() + interval '5 minutes' where host_outbox.id = r.id;
    elsif why = 'fora_do_horario' then
      update public.host_outbox set next_attempt_at = public.offer_window_next(now()) where host_outbox.id = r.id;
    elsif why is not null then
      update public.host_outbox set status = 'cancelado', last_error = why where host_outbox.id = r.id;
    end if;
  end loop;

  room := least(greatest(p_limit, 0), greatest(p_hourly_cap
    - (select count(*)::int from public.whatsapp_outbox where status = 'enviado' and sent_at > now() - interval '1 hour')
    - (select count(*)::int from public.host_outbox where status = 'enviado' and sent_at > now() - interval '1 hour'), 0));
  if room = 0 then return; end if;

  return query
  with due as (
    select o.id from public.host_outbox o
    where o.status = 'pendente' and o.send_after <= now() and o.next_attempt_at <= now()
    order by (o.kind like 'oferta\_%'), o.send_after, o.id
    limit room
    for update skip locked
  ), upd as (
    update public.host_outbox o set attempts = o.attempts + 1, next_attempt_at = now() + interval '10 minutes'
    from due where o.id = due.id
    returning o.id, o.kind, o.user_id, o.event_id, o.order_id, o.attempts
  )
  select upd.id, upd.kind, w.whatsapp_phone,
         nullif(split_part(btrim(coalesce(p.display_name, '')), ' ', 1), ''),
         upd.event_id, e.title, e.code, po.plan_code, upd.attempts,
         uo.expires_at,
         case when uo.id is not null then public.offer_amount(uo, pl, pl.price_cents, 0) end,
         case when uo.id is not null then pl.price_cents end
  from upd
  join public.host_whatsapp w on w.user_id = upd.user_id
  join public.events e on e.id = upd.event_id
  left join public.profiles p on p.id = upd.user_id
  left join public.payment_orders po on po.id = upd.order_id
  left join public.plans pl on pl.code = 'ate150'
  left join public.upgrade_offers uo on upd.kind like 'oferta\_%' and uo.id = (public.upgrade_offer_active(upd.event_id)).id;
end $$;
revoke all on function public.host_claim_batch(int, int) from public, anon, authenticated;
grant execute on function public.host_claim_batch(int, int) to service_role;
