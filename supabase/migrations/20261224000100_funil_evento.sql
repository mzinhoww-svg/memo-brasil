-- Funil do evento: onde a festa para entre criar a câmera e pagar. Spec: specs/projects/paywall-na-pratica (fases 5 e 12).
-- ADITIVA: não muda preço, pedido, oferta, convite nem direito existente.
--
-- Convidados, limite e pagamento já estão no banco; aqui entram só os três toques que ele não via. Uma linha por evento e passo,
-- sem dado pessoal. Erros: MM004 forbidden · MM005 invalid.

create table public.event_steps (
  event_id uuid not null references public.events on delete cascade,
  step text not null check (step in ('convite_enviado', 'plano_visto', 'pagamento_aberto')),
  first_at timestamptz not null default now(),
  primary key (event_id, step)
);
alter table public.event_steps enable row level security; -- nenhuma policy: só as funções abaixo (definer) leem e gravam
revoke all on public.event_steps from public, anon, authenticated, service_role;

create function public.event_step_mark(p_event uuid, p_step text) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_host(p_event) then raise exception 'forbidden' using errcode = 'MM004'; end if;
  if p_step is null or p_step not in ('convite_enviado', 'plano_visto', 'pagamento_aberto') then raise exception 'invalid' using errcode = 'MM005'; end if;
  insert into public.event_steps (event_id, step) values (p_event, p_step) on conflict do nothing;
end $$;
revoke all on function public.event_step_mark(uuid, text) from public, anon, service_role;
grant execute on function public.event_step_mark(uuid, text) to authenticated;

-- Por semana de criação do evento (fuso de Cuiabá, semana começa na segunda), os MESMOS eventos em todas as colunas. Mesmos filtros de
-- admin_conversion_weekly. `measuredSince`: primeiro toque gravado; antes dele, os três passos são "sem dado", não zero.
-- `sales`: vendas de todos os tempos por plano. A taxa vem de platform_settings.validapay_fee {"fixedCents", "pct"}; sem ela, feeCents é null.
create function public.admin_event_funnel(p_weeks int default 8) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  w int := least(greatest(coalesce(p_weeks, 8), 1), 52);
  tz constant text := 'America/Cuiaba';
  first_week date := (date_trunc('week', now() at time zone tz) - make_interval(weeks => w - 1))::date;
  fee jsonb := (select s.value from public.platform_settings s where s.key = 'validapay_fee' and jsonb_typeof(s.value) = 'object');
begin
  if not public.is_platform_staff() then raise exception 'forbidden' using errcode = 'MM004'; end if;
  return (
    with weeks as (
      select g::date as week from generate_series(first_week, (now() at time zone tz)::date, interval '7 days') g
    ), ev as (
      select e.id, date_trunc('week', e.created_at at time zone tz)::date as week,
             (select count(*) from public.participants p where p.event_id = e.id and p.user_id <> e.host_id) as guests,
             (select coalesce(array_agg(s.step), '{}') from public.event_steps s where s.event_id = e.id) as steps,
             exists (select 1 from public.payment_orders o where o.event_id = e.id and o.status = 'pago' and o.provider_env = 'production') as paid
      from public.events e
      where e.created_at at time zone tz >= first_week and e.deleted_at is null and not e.is_test and public.metrics_counts_host(e.host_id)
    ), sold as (
      select o.plan_code, o.amount_cents, o.refunded_cents
      from public.payment_orders o left join public.events e on e.id = o.event_id
      where o.paid_at is not null and o.provider_env = 'production' and o.status in ('pago', 'estornado') and not coalesce(e.is_test, false)
        and public.metrics_counts_host(o.host_id)
    )
    select jsonb_build_object(
      'weeks', w, 'generatedAt', now(), 'measuredSince', (select min(s.first_at) from public.event_steps s),
      'rows', (select coalesce(jsonb_agg(jsonb_build_object(
        'week', wk.week,
        'created', (select count(*) from ev where ev.week = wk.week),
        'invited', (select count(*) from ev where ev.week = wk.week and 'convite_enviado' = any (ev.steps)),
        'guest1', (select count(*) from ev where ev.week = wk.week and ev.guests >= 1),
        'guest10', (select count(*) from ev where ev.week = wk.week and ev.guests >= 10),
        'plan', (select count(*) from ev where ev.week = wk.week and 'plano_visto' = any (ev.steps)),
        'checkout', (select count(*) from ev where ev.week = wk.week and 'pagamento_aberto' = any (ev.steps)),
        'paid', (select count(*) from ev where ev.week = wk.week and ev.paid)
      ) order by wk.week desc), '[]'::jsonb) from weeks wk),
      'sales', (select coalesce(jsonb_agg(x.r order by x.gross desc), '[]'::jsonb) from (
        select sum(sold.amount_cents) as gross, jsonb_build_object(
          'plan', coalesce(p.name, sold.plan_code), 'code', sold.plan_code,
          'sold', count(*) filter (where sold.refunded_cents < sold.amount_cents), 'grossCents', sum(sold.amount_cents), 'refundedCents', sum(sold.refunded_cents),
          'feeCents', case when fee is not null then round(sum(coalesce((fee ->> 'fixedCents')::numeric, 0) + sold.amount_cents * coalesce((fee ->> 'pct')::numeric, 0) / 100))::int end) as r
        from sold left join public.plans p on p.code = sold.plan_code group by sold.plan_code, p.name) x))
  );
end $$;
revoke all on function public.admin_event_funnel(int) from public, anon;
grant execute on function public.admin_event_funnel(int) to authenticated;
