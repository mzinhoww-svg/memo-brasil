-- "Até 50 convidados" por R$ 9,90 vira plano normal, sem prazo (decisão do operador em 23/12/2026).
-- Antes só era vendido a quem tinha uma oferta do quiz aberta havia menos de 30 minutos (20261218000100_funil_quiz.sql).
-- Preço, pedidos e direitos existentes não mudam. Voltar atrás: offer_only = true no ate50 e a cotação de 20261218000200.

-- entra no catálogo público (list_public_plans) e deixa de exigir oferta viva na cotação
update public.plans set offer_only = false, updated_at = now() where code = public.funnel_offer_plan();

-- cotação: a que está em produção (igual à de 20261218000200), com uma regra trocada. R$ 9,90 já é o preço final: nem o presente
-- de boas-vindas nem os 20% do limite do grátis baixam o plano de 50. Antes isso vinha de offer_only.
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
  if offer.id is not null and not pl.is_free and not v_offer_only and pl.code <> public.funnel_offer_plan() then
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

-- o lead serve agora só para dizer de qual quiz o evento veio: quem demora mais de 30 minutos também entra no relatório do funil.
-- Igual à de 20261218000100, sem a recusa por prazo vencido.
create or replace function public.funnel_offer_claim(p_lead uuid, p_event uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l public.funnel_leads;
begin
  if auth.uid() is null or not exists (select 1 from public.events where id = p_event and host_id = auth.uid() and deleted_at is null) then
    raise exception 'forbidden' using errcode = 'MM004';
  end if;
  select * into l from public.funnel_leads where id = p_lead for update;
  if l.id is null then return null; end if;
  if l.event_id is not null and l.event_id <> p_event then return null; end if;
  if l.event_id is null then
    if exists (select 1 from public.funnel_leads where event_id = p_event) then return null; end if; -- um lead por evento
    if (select source from public.effective_entitlement(p_event)) <> 'gratis' then return null; end if;
    update public.funnel_leads set event_id = p_event, user_id = auth.uid(), claimed_at = now() where id = p_lead;
  end if;
  return jsonb_build_object('planCode', public.funnel_offer_plan(), 'expiresAt', l.offer_expires_at);
end $$;
