-- Popup de oferta: "por mais R$ X, cabem 150 convidados" antes de pagar o de 50, e "a câmera encheu" no painel do grátis.
-- ADITIVA: não muda preço, pedido, oferta nem direito existente. Spec: specs/projects/popup-oferta.
--
-- O banco decide se mostra e devolve todos os números. Liga e desliga pela chave `popup_oferta` (Master, Configurações); sem linha
-- em feature_flags = desligado, como printed_album. Evento de teste vê mesmo com a chave desligada.
-- Erros: MM004 forbidden · MM005 invalid.

-- ---------------------------------------------------------------- uma linha por evento e tipo (sem dado pessoal)
create table public.upsell_prompts (
  event_id uuid not null references public.events on delete cascade,
  kind text not null check (kind in ('antes_de_pagar', 'limite')),
  shown_at timestamptz not null default now(),
  choice text check (choice in ('aceitou', 'ficou')),
  chosen_at timestamptz,
  primary key (event_id, kind)
);
alter table public.upsell_prompts enable row level security; -- nenhuma policy: só as funções abaixo (definer) leem e gravam
revoke all on public.upsell_prompts from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------- mostrar? null = não. Não marca como visto (quem marca é upsell_mark)
create function public.upsell_open(p_event uuid, p_kind text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  is_test_event boolean;
  eff record;
  small public.plans;
  big public.plans;
  small_quote jsonb;
  big_quote jsonb;
  offer public.upgrade_offers;
  guests int;
begin
  if auth.uid() is null or not public.is_host(p_event) then raise exception 'forbidden' using errcode = 'MM004'; end if; -- evento apagado também cai aqui
  if p_kind is null or p_kind not in ('antes_de_pagar', 'limite') then raise exception 'invalid' using errcode = 'MM005'; end if;

  select e.is_test into is_test_event from public.events e where e.id = p_event;
  if not is_test_event and not exists (select 1 from public.feature_flags f where f.key = 'popup_oferta' and f.enabled) then return null; end if;
  -- além da spec: a cotação não olha esta chave, e com o checkout desligado nenhum dos dois planos pode ser comprado
  if not exists (select 1 from public.feature_flags f where f.key = 'validapay_checkout' and f.enabled) then return null; end if;

  select * into small from public.plans where code = public.funnel_offer_plan();
  select * into big from public.plans where code = 'ate150';
  select * into eff from public.effective_entitlement(p_event);

  if p_kind = 'antes_de_pagar' then
    -- mesma ordem de trava de quem abre pedido e de quem entra na festa: evento primeiro, depois a oferta
    perform 1 from public.events where id = p_event for no key update; -- não "for update": a chave estrangeira de quem chama claim_welcome_offer direto travaria em cruz
    if exists (select 1 from public.upsell_prompts u where u.event_id = p_event) then return null; end if; -- o do painel também conta
    if exists (select 1 from public.payment_orders o where o.event_id = p_event) then return null; end if;
    if exists (select 1 from public.funnel_leads l where l.event_id = p_event and l.guests <= small.max_guests) then return null; end if;
  else
    if exists (select 1 from public.upsell_prompts u where u.event_id = p_event and u.kind = 'limite') then return null; end if;
    if exists (select 1 from public.payment_orders o where o.event_id = p_event and o.status in ('criado', 'pendente')) then return null; end if;
    select count(*)::int into guests from public.participants p join public.events e on e.id = p.event_id
     where p.event_id = p_event and p.user_id <> e.host_id;
    if eff.source <> 'gratis' or eff.max_guests is null or guests < eff.max_guests then return null; end if;
  end if;

  small_quote := public.payments_quote_internal(p_event, small.code);
  big_quote := public.payments_quote_internal(p_event, big.code);
  if not (small_quote ->> 'payable')::boolean or not (big_quote ->> 'payable')::boolean then return null; end if;

  -- o presente e o WhatsApp dele só ficam se o popup for mesmo aparecer: sem diferença a oferecer, o bloco desfaz os dois
  begin
    if p_kind = 'antes_de_pagar' then
      perform public.claim_welcome_offer(p_event);
      big_quote := public.payments_quote_internal(p_event, big.code);
    end if;
    if not (big_quote ->> 'payable')::boolean or (big_quote ->> 'amountCents')::int <= (small_quote ->> 'amountCents')::int then
      raise exception 'nadaaoferecer' using errcode = 'MM099';
    end if;
  exception when sqlstate 'MM099' then
    return null;
  end;

  offer := public.upgrade_offer_active(p_event);
  return jsonb_build_object(
      'kind', p_kind,
      'from', jsonb_build_object('code', small.code, 'amountCents', small_quote -> 'amountCents', 'maxGuests', small.max_guests, 'maxShots', small.max_shots),
      'to', jsonb_build_object('code', big.code, 'amountCents', big_quote -> 'amountCents', 'maxGuests', big.max_guests, 'maxShots', big.max_shots)
        || case when big_quote ? 'listCents' then jsonb_build_object('listCents', big_quote -> 'listCents') else '{}'::jsonb end,
      'laterCents', big.price_cents - small.price_cents)
    || case when big_quote ? 'listCents'
            then jsonb_build_object('gift', offer.kind = 'boas_vindas' and offer.limit_reached_at is null, 'expiresAt', big_quote -> 'offerExpiresAt')
            else '{}'::jsonb end
    || case when p_kind = 'limite'
            then jsonb_build_object('current', jsonb_build_object('maxGuests', eff.max_guests, 'maxShots', eff.max_shots))
            else '{}'::jsonb end;
end $$;
revoke all on function public.upsell_open(uuid, text) from public, anon, service_role;
grant execute on function public.upsell_open(uuid, text) to authenticated;

-- ---------------------------------------------------------------- apareceu / o que a pessoa escolheu (a primeira escolha vale)
create function public.upsell_mark(p_event uuid, p_kind text, p_step text) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_host(p_event) then raise exception 'forbidden' using errcode = 'MM004'; end if;
  if p_kind is null or p_kind not in ('antes_de_pagar', 'limite') or p_step is null or p_step not in ('visto', 'aceitou', 'ficou') then
    raise exception 'invalid' using errcode = 'MM005';
  end if;
  if p_step = 'visto' then
    insert into public.upsell_prompts (event_id, kind) values (p_event, p_kind) on conflict do nothing;
  else
    -- a spec só atualiza; aqui a escolha também cria a linha, porque a tela não espera o "visto" e ele pode chegar depois ou se perder
    insert into public.upsell_prompts as u (event_id, kind, choice, chosen_at) values (p_event, p_kind, p_step, now())
    on conflict (event_id, kind) do update set choice = excluded.choice, chosen_at = excluded.chosen_at where u.choice is null;
  end if;
end $$;
revoke all on function public.upsell_mark(uuid, text, text) from public, anon, service_role;
grant execute on function public.upsell_mark(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------- Master: a de produção (igual à de 20261111000510), com a chave e os números
create or replace function public.admin_config_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare st jsonb; fl jsonb; wh jsonb; pop jsonb;
begin
  if not public.is_master() then raise exception 'forbidden' using errcode = 'MM004'; end if;
  select coalesce(jsonb_object_agg(s.key, s.value), '{}'::jsonb) into st from public.platform_settings s
   where s.key in ('validapay_pix_expiry_minutes', 'capacity_grace_pct', 'support_email', 'support_phone', 'company_legal_name', 'company_cnpj');
  select jsonb_build_object(
           'validapay_checkout', coalesce(bool_or(f.enabled) filter (where f.key = 'validapay_checkout'), false),
           'validapay_card', coalesce(bool_or(f.enabled) filter (where f.key = 'validapay_card'), false),
           'printed_album', coalesce(bool_or(f.enabled) filter (where f.key = 'printed_album'), false),
           'popup_oferta', coalesce(bool_or(f.enabled) filter (where f.key = 'popup_oferta'), false)) into fl from public.feature_flags f;
  select jsonb_build_object('lastAt', max(i.received_at), 'pending', count(*) filter (where i.processed_at is null),
                            'failing', count(*) filter (where i.processed_at is null and i.attempts >= 3)) into wh from public.validapay_webhook_inbox i;
  -- últimos 30 dias, os dois popups juntos. Pagamento conta por evento: quem viu os dois não vira dois pagantes
  select jsonb_build_object('shown', count(*), 'accepted', count(*) filter (where s.choice = 'aceitou'),
                            'paidUp', count(distinct s.event_id) filter (where s.paid_up), 'paidAny', count(distinct s.event_id) filter (where s.paid_any)) into pop
    from (
      select u.event_id, u.choice, coalesce(paid.any_plan, false) as paid_any, coalesce(paid.up, false) as paid_up
        from public.upsell_prompts u join public.events e on e.id = u.event_id
        cross join lateral (
          select bool_or(true) as any_plan, bool_or(o.plan_code = 'ate150') as up from public.payment_orders o
           where o.event_id = u.event_id and o.status = 'pago' and o.provider_env = 'production' and o.paid_at >= u.shown_at) paid
       where u.shown_at >= now() - interval '30 days' and not e.is_test and public.metrics_counts_host(e.host_id)) s;
  return jsonb_build_object(
    'paymentsEnv', public.payments_env(),
    'flags', fl,
    'settings', jsonb_build_object(
      'pixMinutes', case when jsonb_typeof(st -> 'validapay_pix_expiry_minutes') = 'number' and (st ->> 'validapay_pix_expiry_minutes') ~ '^[0-9]+$'
                         then (st ->> 'validapay_pix_expiry_minutes')::int else 15 end,
      'supportEmail', nullif(btrim(coalesce(st ->> 'support_email', '')), ''),
      'supportPhone', nullif(btrim(coalesce(st ->> 'support_phone', '')), ''),
      'companyLegalName', nullif(btrim(coalesce(st ->> 'company_legal_name', '')), ''),
      'companyCnpj', nullif(btrim(coalesce(st ->> 'company_cnpj', '')), ''),
      'capacityGracePct', case when jsonb_typeof(st -> 'capacity_grace_pct') = 'number' then least(greatest((st ->> 'capacity_grace_pct')::numeric, 0), 100) else 0 end),
    'webhook', wh,
    'popup', pop);
end $$;

revoke all on function public.admin_config_overview() from public, anon;
grant execute on function public.admin_config_overview() to authenticated;
