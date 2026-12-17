-- Presente de boas-vindas: quem escolhe ficar no grátis ganha 20% em qualquer plano pago por 72 h. ADITIVA (preço de tabela não muda).
-- Aprovado pelo operador em 16/12/2026 (régua de ofertas, item 1: só na tela, sem WhatsApp).
--
-- "Escolheu o grátis" = terminou o assistente sem faixa escolhida e caiu em /criar/pronto. Essa tela chama claim_welcome_offer.
-- Quem veio da home com uma faixa (?plano=ate150) vai direto para o plano, sem passar por aqui: não ganha desconto que não pediu.
-- Usa a MESMA tabela e a MESMA cotação da oferta do limite (upgrade_offers, uma por evento). Não soma: se o limite chega com o
-- presente ainda valendo, a oferta continua de 20% e passa a vencer no que for mais tarde (o prazo do presente ou 48 h do limite),
-- e o aviso do limite sai no WhatsApp como antes.

alter table public.upgrade_offers add column kind text not null default 'limite' check (kind in ('limite', 'boas_vindas'));
alter table public.upgrade_offers add column limit_reached_at timestamptz;
update public.upgrade_offers set limit_reached_at = created_at where limit_reached_at is null;

-- ---------------------------------------------------------------- o presente (só o anfitrião, uma vez por evento)
create function public.claim_welcome_offer(p_event uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.events; offer public.upgrade_offers; list_cents int;
begin
  if auth.uid() is null or not public.is_host(p_event) then raise exception 'forbidden' using errcode = 'MM004'; end if;
  select * into e from public.events where id = p_event and deleted_at is null;
  if e.id is null or e.is_test then return null; end if;
  -- só logo depois de criar (evita quem volta a /criar/pronto dias depois) e antes de a festa acabar
  if e.created_at < now() - interval '24 hours' then return null; end if;
  if now() >= public.event_end(e.start_at, e.duration_hours, e.ended_at) then return null; end if;
  if (select source from public.effective_entitlement(p_event)) <> 'gratis' then return null; end if;
  insert into public.upgrade_offers (event_id, kind, percent, expires_at)
  values (p_event, 'boas_vindas', 20, least(now() + interval '72 hours', public.event_end(e.start_at, e.duration_hours, e.ended_at)))
  on conflict (event_id) do nothing;
  offer := public.upgrade_offer_active(p_event);
  if offer.id is null then return null; end if;
  select price_cents into list_cents from public.plans where code = 'ate150';
  return jsonb_build_object('percent', offer.percent, 'expiresAt', offer.expires_at, 'kind', offer.kind,
    'planCode', 'ate150', 'listCents', list_cents, 'amountCents', round(list_cents * (100 - offer.percent) / 100.0)::int);
end $$;
revoke all on function public.claim_welcome_offer(uuid) from public, anon;
grant execute on function public.claim_welcome_offer(uuid) to authenticated;

-- ---------------------------------------------------------------- limite: cria a oferta, ou estende o presente que ainda vale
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
    set limit_reached_at = now(), expires_at = greatest(o.expires_at, now() + interval '48 hours'), percent = greatest(o.percent, 20)
    where o.limit_reached_at is null and o.redeemed_at is null;
  if found then
    insert into public.host_outbox (user_id, event_id, kind, send_after) values (e.host_id, p_event, 'ativ_limite', now())
    on conflict do nothing;
  end if;
end $$;
revoke all on function public.upgrade_offer_check(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- painel: diz também de que tipo é a oferta
create or replace function public.event_upgrade_offer(p_event uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare offer public.upgrade_offers; list_cents int;
begin
  if auth.uid() is null or not (public.is_host(p_event) or public.is_master()) then raise exception 'forbidden' using errcode = 'MM004'; end if;
  offer := public.upgrade_offer_active(p_event);
  if offer.id is null then return null; end if;
  select price_cents into list_cents from public.plans where code = 'ate150';
  return jsonb_build_object('percent', offer.percent, 'expiresAt', offer.expires_at,
    'kind', case when offer.limit_reached_at is not null then 'limite' else offer.kind end,
    'planCode', 'ate150', 'listCents', list_cents, 'amountCents', round(list_cents * (100 - offer.percent) / 100.0)::int);
end $$;
revoke all on function public.event_upgrade_offer(uuid) from public, anon;
grant execute on function public.event_upgrade_offer(uuid) to authenticated;
