-- Régua de ofertas, textos 3 e 4 (operador, 17/12/2026: "deixe todos no ar"). Mesmas regras de envio (fila do gateway, vaga de
-- 60 a 90 s, espera de 3 a 5,5 s; ofertas só com a caixa marcada, 1 a cada 3 dias, 9h às 20h).
--   revelou         (aviso de serviço) quando o álbum revela: "X fotos de Y convidados" com o link do painel para baixar.
--   oferta_proximo  (oferta) 30 dias depois da revelação: 15% no próximo evento, por 30 dias. Não sai se a pessoa já criou outro
--                   evento. O desconto fica guardado na conta (host_next_offers) e entra sozinho no próximo evento criado:
--                   vira a oferta do evento (upgrade_offers kind 'proximo'), que a cotação do checkout já aplica.
--                   Quem volta com esse desconto não ganha o presente de boas-vindas (é para quem chega pela primeira vez).

alter table public.upgrade_offers drop constraint if exists upgrade_offers_kind_check;
alter table public.upgrade_offers add constraint upgrade_offers_kind_check check (kind in ('limite', 'boas_vindas', 'proximo'));

create table public.host_next_offers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  source_event_id uuid not null unique references public.events on delete cascade,
  percent int not null check (percent between 1 and 50),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_event_id uuid references public.events on delete set null,
  used_at timestamptz
);
create index host_next_offers_user on public.host_next_offers (user_id) where used_at is null;
alter table public.host_next_offers enable row level security;
revoke all on public.host_next_offers from anon, authenticated;
grant select, insert, update, delete on public.host_next_offers to service_role;

-- ---------------------------------------------------------------- revelou: agenda o aviso e a oferta de 30 dias
create function public.host_outbox_on_reveal() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_test or new.deleted_at is not null then return null; end if;
  insert into public.host_outbox (user_id, event_id, kind, send_after) values (new.host_id, new.id, 'revelou', now()) on conflict do nothing;
  insert into public.host_outbox (user_id, event_id, kind, send_after)
  values (new.host_id, new.id, 'oferta_proximo', new.revealed_at + interval '30 days') on conflict do nothing;
  return null;
end $$;
revoke all on function public.host_outbox_on_reveal() from public, anon, authenticated;
create trigger events_host_outbox_reveal after update of revealed_at on public.events
  for each row when (old.revealed_at is null and new.revealed_at is not null) execute function public.host_outbox_on_reveal();

-- ---------------------------------------------------------------- próximo evento criado: o desconto guardado entra nele
create function public.host_next_offer_apply() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c public.host_next_offers;
begin
  if new.is_test then return null; end if;
  select * into c from public.host_next_offers
   where user_id = new.host_id and used_at is null and expires_at > now() and source_event_id <> new.id
   order by percent desc, expires_at limit 1 for update skip locked;
  if c.id is null then return null; end if;
  insert into public.upgrade_offers (event_id, kind, percent, expires_at)
  values (new.id, 'proximo', c.percent, least(c.expires_at, public.event_end(new.start_at, new.duration_hours, new.ended_at)))
  on conflict (event_id) do nothing;
  if found then update public.host_next_offers set used_event_id = new.id, used_at = now() where id = c.id; end if;
  return null;
end $$;
revoke all on function public.host_next_offer_apply() from public, anon, authenticated;
create trigger events_host_next_offer after insert on public.events for each row execute function public.host_next_offer_apply();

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
  optin := exists (select 1 from public.host_whatsapp w where w.user_id = o.user_id and w.whatsapp_optin and w.whatsapp_phone is not null);
  -- depois da festa: o álbum revelou (aviso de serviço) e, 30 dias depois, o desconto do próximo evento (oferta)
  if o.kind = 'revelou' then
    if e.revealed_at is null then return 'sem_revelacao'; end if;
    if o.send_after < now() - interval '24 hours' then return 'atrasado'; end if;
    if not optin then return 'sem_optin'; end if;
    return null;
  elsif o.kind = 'oferta_proximo' then
    if not exists (select 1 from public.user_contact_phone c where c.user_id = o.user_id and c.marketing_optin) then return 'sem_autorizacao'; end if;
    if exists (select 1 from public.events x where x.host_id = o.user_id and x.id <> e.id and x.deleted_at is null and not x.is_test
               and x.created_at >= coalesce(e.revealed_at, e.start_at)) then
      return 'ja_criou';
    end if;
    if exists (select 1 from public.host_outbox x where x.user_id = o.user_id and x.id <> o.id and (x.kind like 'oferta\_%' or x.with_offer)
               and x.status = 'enviado' and x.sent_at > now() - interval '3 days') then
      return 'oferta_recente';
    end if;
    if o.send_after < now() - interval '7 days' then return 'atrasado'; end if;
    if not optin then return 'sem_optin'; end if;
    if public.offer_window_next(now()) is not null then return 'fora_do_horario'; end if;
    return null;
  end if;
  if e.start_at + coalesce(e.duration_hours, 6) * interval '1 hour' < now() then return 'evento_passou'; end if;

  if o.kind = 'oferta_presente' then
    offer := public.upgrade_offer_active(e.id);
    if offer.id is null or offer.kind <> 'boas_vindas' or offer.limit_reached_at is not null then return 'sem_oferta'; end if;
    if offer.expires_at < now() + interval '2 hours' then return 'pouco_tempo'; end if;
    if not exists (select 1 from public.user_contact_phone c where c.user_id = o.user_id and c.marketing_optin) then return 'sem_autorizacao'; end if;
    if exists (select 1 from public.host_outbox x where x.user_id = o.user_id and x.id <> o.id and (x.kind like 'oferta\_%' or x.with_offer)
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

-- ---------------------------------------------------------------- retirada: valores da oferta, cupom do próximo evento e números do álbum
drop function public.host_claim_batch(int, int);
create function public.host_claim_batch(p_limit int, p_hourly_cap int)
returns table (id bigint, kind text, phone text, host_name text, event_id uuid, event_title text, event_code text, plan_code text, attempts int,
               offer_expires_at timestamptz, offer_amount_cents int, offer_list_cents int,
               offer_percent int, stat_photos int, stat_guests int)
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
    update public.host_outbox o set attempts = o.attempts + 1, next_attempt_at = now() + interval '10 minutes',
      with_offer = case when o.kind = 'ativ_vespera' then public.host_offer_eligible(o.user_id, o.event_id, o.id) else o.with_offer end
    from due where o.id = due.id
    returning o.id, o.kind, o.user_id, o.event_id, o.order_id, o.attempts, o.with_offer
  ), cupom as (
    -- texto 4: o desconto do próximo evento nasce quando a mensagem sai (vale 30 dias)
    insert into public.host_next_offers (user_id, source_event_id, percent, expires_at)
    select upd.user_id, upd.event_id, 15, now() + interval '30 days' from upd where upd.kind = 'oferta_proximo'
    on conflict (source_event_id) do update set percent = public.host_next_offers.percent
    returning source_event_id, percent, expires_at
  )
  select upd.id, upd.kind, w.whatsapp_phone,
         nullif(split_part(btrim(coalesce(p.display_name, '')), ' ', 1), ''),
         upd.event_id, e.title, e.code, po.plan_code, upd.attempts,
         coalesce(uo.expires_at, cp.expires_at),
         case when uo.id is not null then public.offer_amount(uo, pl, pl.price_cents, 0) end,
         case when uo.id is not null then pl.price_cents end,
         cp.percent,
         case when upd.kind = 'revelou' then (select count(*)::int from public.photos ph where ph.event_id = upd.event_id and ph.deleted_at is null and ph.status = 'visivel' and ph.upload_status = 'pronta') end,
         case when upd.kind = 'revelou' then (select count(*)::int from public.participants pa where pa.event_id = upd.event_id and pa.user_id <> e.host_id) end
  from upd
  join public.host_whatsapp w on w.user_id = upd.user_id
  join public.events e on e.id = upd.event_id
  left join public.profiles p on p.id = upd.user_id
  left join public.payment_orders po on po.id = upd.order_id
  left join public.plans pl on pl.code = 'ate150'
  left join cupom cp on cp.source_event_id = upd.event_id and upd.kind = 'oferta_proximo'
  left join public.upgrade_offers uo on ((upd.kind like 'oferta\_%' and upd.kind <> 'oferta_proximo') or upd.with_offer) and uo.id = (public.upgrade_offer_active(upd.event_id)).id;
end $$;
revoke all on function public.host_claim_batch(int, int) from public, anon, authenticated;
grant execute on function public.host_claim_batch(int, int) to service_role;
