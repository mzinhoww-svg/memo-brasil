-- Preços novos (decisão do operador em 16/12/2026, cartão "Preços redondos"):
--   Até 150 convidados: R$ 29,90 (antes R$ 147). Até 300: R$ 53,90 (o dobro menos 10%, arredondado; antes R$ 297).
--   "Quem assinar agora": o presente de boas-vindas (72 h depois de criar o evento no grátis) passa a ser PREÇO FIXO,
--   R$ 19,90 no de 150 e R$ 35,90 no de 300, no lugar dos 20%. A oferta do limite do grátis continua 20%.
-- Pedidos já abertos mantêm o valor que tinham (o valor fica no pedido).

update public.plans set price_cents = 2990, updated_at = now() where code = 'ate150';
update public.plans set price_cents = 5390, updated_at = now() where code = 'ate300';
-- oferta do quiz (plano só de oferta, 30 min): R$ 9,90 (decisão de 16/12/2026; antes R$ 19,90)
update public.plans set price_cents = 990, updated_at = now() where code = 'ate50';

-- preço do presente por plano (null = o plano não tem preço de presente; vale o percentual da oferta)
alter table public.plans add column if not exists welcome_price_cents int check (welcome_price_cents is null or welcome_price_cents > 0);
update public.plans set welcome_price_cents = 1990 where code = 'ate150';
update public.plans set welcome_price_cents = 3590 where code = 'ate300';

-- valor com a oferta: presente = preço fixo do plano (se houver e for compra a partir do grátis); senão o percentual
create function public.offer_amount(p_offer public.upgrade_offers, p_plan public.plans, p_list int, p_from int) returns int
language sql immutable set search_path = '' as $$
  select case
    when p_offer.kind = 'boas_vindas' and p_plan.welcome_price_cents is not null and coalesce(p_from, 0) = 0
      then least(p_plan.welcome_price_cents, p_list)
    else round(p_list * (100 - p_offer.percent) / 100.0)::int
  end
$$;
revoke all on function public.offer_amount(public.upgrade_offers, public.plans, int, int) from public, anon, authenticated;

-- percentual mostrado na tela (arredondado), a partir do valor real
create function public.offer_pct(p_list int, p_amount int) returns int
language sql immutable set search_path = '' as $$
  select case when p_list > 0 then round(100 - p_amount * 100.0 / p_list)::int else 0 end
$$;
revoke all on function public.offer_pct(int, int) from public, anon, authenticated;

-- ---------------------------------------------------------------- cotação (a de produção, com o valor do presente)
-- Mantém as regras do plano de oferta do funil (20261218000100_funil_quiz.sql): offer_only sem desconto e só com a oferta valendo.
create or replace function public.payments_quote_internal(p_event uuid, p_plan text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  ev public.events;
  pl public.plans;
  eff record;
  env text := public.payments_env();
  from_price int := 0;
  amount int;
  list_amount int;
  offer public.upgrade_offers;
  v_offer_only boolean;
  reason text := 'ok';
begin
  select * into ev from public.events where id = p_event and deleted_at is null;
  if not found then raise exception 'forbidden' using errcode = 'MM004'; end if;
  select * into pl from public.plans where code = p_plan;
  if not found then raise exception 'invalid' using errcode = 'MM005'; end if;
  v_offer_only := pl.offer_only;
  select * into eff from public.effective_entitlement(p_event);
  if eff.source = 'pago' then
    select p.price_cents into from_price from public.plans p where p.code = eff.plan_code;
  elsif pl.pack_of is not null and eff.source in ('cortesia', 'codigo') and public.payments_plan_covered(p_event, pl.pack_of) then
    select p.price_cents into from_price from public.plans p where p.code = pl.pack_of;
  end if;
  list_amount := greatest(pl.price_cents - coalesce(from_price, 0), 0);
  amount := list_amount;
  offer := public.upgrade_offer_active(p_event);
  if offer.id is not null and not pl.is_free and not v_offer_only then
    amount := public.offer_amount(offer, pl, list_amount, from_price);
  end if;
  if now() >= public.event_end(ev.start_at, ev.duration_hours, ev.ended_at) then
    reason := 'evento_encerrado';
  elsif env = 'desligado' or (env = 'sandbox' and not pl.sandbox_active) or (env = 'production' and not pl.production_active) then
    reason := 'plano_inativo';
  elsif pl.is_free or public.payments_plan_covered(p_event, p_plan) or amount = 0 then
    reason := 'ja_incluido';
  elsif v_offer_only and not public.funnel_offer_active(p_event) then
    reason := 'plano_inativo';
  elsif amount < 100 then
    reason := 'valor_minimo';
  end if;
  return jsonb_build_object('planCode', pl.code, 'fromPlanCode', eff.plan_code, 'amountCents', amount,
                            'payable', reason = 'ok', 'reason', reason)
      || case when amount < list_amount
              then jsonb_build_object('listCents', list_amount, 'discountPct', public.offer_pct(list_amount, amount), 'offerExpiresAt', offer.expires_at)
              else '{}'::jsonb end;
end $$;

-- ---------------------------------------------------------------- presente e painel: valor do plano de 150 com o presente
create or replace function public.claim_welcome_offer(p_event uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.events; offer public.upgrade_offers; pl public.plans; amount int;
begin
  if auth.uid() is null or not public.is_host(p_event) then raise exception 'forbidden' using errcode = 'MM004'; end if;
  select * into e from public.events where id = p_event and deleted_at is null;
  if e.id is null or e.is_test then return null; end if;
  if e.created_at < now() - interval '24 hours' then return null; end if;
  if now() >= public.event_end(e.start_at, e.duration_hours, e.ended_at) then return null; end if;
  if (select source from public.effective_entitlement(p_event)) <> 'gratis' then return null; end if;
  insert into public.upgrade_offers (event_id, kind, percent, expires_at)
  values (p_event, 'boas_vindas', 20, least(now() + interval '72 hours', public.event_end(e.start_at, e.duration_hours, e.ended_at)))
  on conflict (event_id) do nothing;
  offer := public.upgrade_offer_active(p_event);
  if offer.id is null then return null; end if;
  select * into pl from public.plans where code = 'ate150';
  amount := public.offer_amount(offer, pl, pl.price_cents, 0);
  return jsonb_build_object('percent', public.offer_pct(pl.price_cents, amount), 'expiresAt', offer.expires_at, 'kind', offer.kind,
    'planCode', 'ate150', 'listCents', pl.price_cents, 'amountCents', amount);
end $$;
revoke all on function public.claim_welcome_offer(uuid) from public, anon;
grant execute on function public.claim_welcome_offer(uuid) to authenticated;

create or replace function public.event_upgrade_offer(p_event uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare offer public.upgrade_offers; pl public.plans; amount int;
begin
  if auth.uid() is null or not (public.is_host(p_event) or public.is_master()) then raise exception 'forbidden' using errcode = 'MM004'; end if;
  offer := public.upgrade_offer_active(p_event);
  if offer.id is null then return null; end if;
  select * into pl from public.plans where code = 'ate150';
  amount := public.offer_amount(offer, pl, pl.price_cents, 0);
  return jsonb_build_object('percent', public.offer_pct(pl.price_cents, amount), 'expiresAt', offer.expires_at,
    'kind', case when offer.limit_reached_at is not null then 'limite' else offer.kind end,
    'planCode', 'ate150', 'listCents', pl.price_cents, 'amountCents', amount);
end $$;
revoke all on function public.event_upgrade_offer(uuid) from public, anon;
grant execute on function public.event_upgrade_offer(uuid) to authenticated;

-- ---------------------------------------------------------------- limite depois do presente VENCIDO: vira oferta de limite (20%)
-- (presente ainda valendo: continua o preço do presente, que é menor, com o prazo mais longo dos dois)
create or replace function public.upgrade_offer_check(p_event uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.events;
begin
  if exists (select 1 from public.upgrade_offers where event_id = p_event and (limit_reached_at is not null or redeemed_at is not null)) then return; end if;
  select * into e from public.events where id = p_event;
  if e.id is null or e.deleted_at is not null or e.is_test then return; end if;
  if now() >= public.event_end(e.start_at, e.duration_hours, e.ended_at) then return; end if;
  if (select source from public.effective_entitlement(p_event)) <> 'gratis' then return; end if;
  if not public.event_near_free_limit(p_event) then return; end if;
  insert into public.upgrade_offers as o (event_id, limit_reached_at) values (p_event, now())
  on conflict (event_id) do update
    set limit_reached_at = now(), expires_at = greatest(o.expires_at, now() + interval '48 hours'), percent = greatest(o.percent, 20),
        kind = case when o.expires_at <= now() then 'limite' else o.kind end
    where o.limit_reached_at is null and o.redeemed_at is null;
  if found then
    insert into public.host_outbox (user_id, event_id, kind, send_after) values (e.host_id, p_event, 'ativ_limite', now())
    on conflict do nothing;
  end if;
end $$;
revoke all on function public.upgrade_offer_check(uuid) from public, anon, authenticated;
