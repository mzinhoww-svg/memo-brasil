-- pgTAP · funil do evento: só o anfitrião marca os passos, uma vez cada; a equipe lê as contagens por semana e as vendas por plano.
begin;
select no_plan();

create schema tests;
create function tests.login(p_user uuid, p_master boolean default false) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated', 'is_anonymous', false, 'aal', 'aal2',
    'app_metadata', case when p_master then json_build_object('role', 'master') else '{}'::json end)::text, true);
  set local role authenticated;
end $$;
grant usage on schema tests to authenticated;
grant execute on all functions in schema tests to authenticated;

insert into auth.users (id, aud, role, email, is_anonymous) values
  ('00000000-0000-4000-8000-0000000063a1', 'authenticated', 'authenticated', 'host63@test.local', false),
  ('00000000-0000-4000-8000-0000000063a2', 'authenticated', 'authenticated', 'dono63@test.local', false),
  ('00000000-0000-4000-8000-0000000063f1', 'authenticated', 'authenticated', 'staff63@test.local', false);
insert into auth.users (id, aud, role, email, is_anonymous)
  select ('00000000-0000-4000-8000-0000000063c' || g)::uuid, 'authenticated', 'authenticated', 'c' || g || 'x63@test.local', false from generate_series(0, 9) g;
insert into public.profiles (id) select id from auth.users where email like '%63@test.local' on conflict do nothing;
select set_config('mm.audit_reason', 'teste 63', true);
insert into public.platform_roles (user_id, role) values ('00000000-0000-4000-8000-0000000063f1', 'master');
insert into public.platform_settings (key, value) values ('metrics_excluded_hosts', '["00000000-0000-4000-8000-0000000063a2"]') on conflict (key) do update set value = excluded.value;

-- um evento parado em cada passo: criado, convite, 1 convidado, 10 convidados, plano, pagamento, pago; mais um do dono (não conta)
insert into public.events (id, title, category, host_id, host_name, duration_hours, start_at, capacity)
  select ('00000000-0000-4000-8000-0000000063e' || g)::uuid, 'Passo ' || g, 'festa', '00000000-0000-4000-8000-0000000063a1', 'H', 6, now() + interval '3 days', 10 from generate_series(1, 7) g;
insert into public.events (id, title, category, host_id, host_name, duration_hours, start_at) values
  ('00000000-0000-4000-8000-0000000063e8', 'Do dono', 'festa', '00000000-0000-4000-8000-0000000063a2', 'D', 6, now() + interval '3 days');
insert into public.participants (event_id, user_id, name)
  select ('00000000-0000-4000-8000-0000000063e' || e)::uuid, '00000000-0000-4000-8000-0000000063c0', 'C' from generate_series(3, 7) e;
insert into public.participants (event_id, user_id, name)
  select ('00000000-0000-4000-8000-0000000063e' || e)::uuid, ('00000000-0000-4000-8000-0000000063c' || g)::uuid, 'C' from generate_series(4, 7) e, generate_series(1, 9) g;

-- ------------------------------------------------------------ marcar
select is((select count(*)::int from public.event_steps), 0, 'começa vazio');
select tests.login('00000000-0000-4000-8000-0000000063f1', true);
select is(public.admin_event_funnel(2) -> 'measuredSince', 'null'::jsonb, 'sem nenhum toque: sem dado');
reset role;

select tests.login('00000000-0000-4000-8000-0000000063a1');
select public.event_step_mark(('00000000-0000-4000-8000-0000000063e' || g)::uuid, 'convite_enviado') from generate_series(2, 7) g;
select public.event_step_mark(('00000000-0000-4000-8000-0000000063e' || g)::uuid, 'plano_visto') from generate_series(5, 7) g;
select public.event_step_mark(('00000000-0000-4000-8000-0000000063e' || g)::uuid, 'pagamento_aberto') from generate_series(6, 7) g;
select throws_ok($$select public.event_step_mark('00000000-0000-4000-8000-0000000063e1', 'outro')$$, 'MM005', null, 'passo desconhecido recusado');
select throws_ok($$select public.event_step_mark('00000000-0000-4000-8000-0000000063e1', null)$$, 'MM005', null, 'passo vazio recusado');
select throws_ok($$select public.event_step_mark('00000000-0000-4000-8000-0000000063e8', 'plano_visto')$$, 'MM004', null, 'evento de outra pessoa recusado');
select throws_ok($$select * from public.event_steps$$, '42501', null, 'a tabela é fechada para leitura');
select throws_ok($$insert into public.event_steps values ('00000000-0000-4000-8000-0000000063e1', 'plano_visto')$$, '42501', null, 'e para escrita');
select throws_ok($$select public.admin_event_funnel(2)$$, 'MM004', null, 'anfitrião não lê o funil');
reset role;
set local role anon;
select throws_ok($$select public.event_step_mark('00000000-0000-4000-8000-0000000063e1', 'plano_visto')$$, '42501', null, 'sem conta não marca');
reset role;

update public.event_steps set first_at = now() - interval '1 hour' where event_id = '00000000-0000-4000-8000-0000000063e2';
select tests.login('00000000-0000-4000-8000-0000000063a1');
select public.event_step_mark('00000000-0000-4000-8000-0000000063e2', 'convite_enviado');
reset role;
select is((select first_at from public.event_steps where event_id = '00000000-0000-4000-8000-0000000063e2'), now() - interval '1 hour', 'segundo toque não muda a hora do primeiro');

-- ------------------------------------------------------------ ler
insert into public.payment_orders (event_id, host_id, plan_code, amount_cents, refunded_cents, status, paid_at, provider, provider_env, idempotency_key) values
  ('00000000-0000-4000-8000-0000000063e7', '00000000-0000-4000-8000-0000000063a1', 'ate150', 2990, 0, 'pago', now(), 'validapay', 'production', gen_random_uuid()),
  (null, '00000000-0000-4000-8000-0000000063a1', 'ate50', 990, 990, 'estornado', now(), 'validapay', 'production', gen_random_uuid()),
  (null, '00000000-0000-4000-8000-0000000063a1', 'ate50', 990, 0, 'expirado', null, 'validapay', 'production', gen_random_uuid()),
  (null, '00000000-0000-4000-8000-0000000063a1', 'ate50', 990, 0, 'pago', now(), 'validapay', 'sandbox', gen_random_uuid()),
  ('00000000-0000-4000-8000-0000000063e8', '00000000-0000-4000-8000-0000000063a2', 'ate150', 2990, 0, 'pago', now(), 'validapay', 'production', gen_random_uuid());
select tests.login('00000000-0000-4000-8000-0000000063f1', true);
select is((public.admin_event_funnel(2) -> 'rows' -> 0) - 'week', '{"created":7,"invited":6,"guest1":5,"guest10":4,"plan":3,"checkout":2,"paid":1}'::jsonb, 'um evento parado em cada passo; o do dono fica de fora');
select is(jsonb_array_length(public.admin_event_funnel(2) -> 'rows'), 2, 'duas semanas, com a que ainda não teve evento');
select is((select jsonb_agg(s - 'plan') from jsonb_array_elements(public.admin_event_funnel(2) -> 'sales') s),
  '[{"code":"ate150","sold":1,"grossCents":2990,"refundedCents":0,"feeCents":null},{"code":"ate50","sold":0,"grossCents":990,"refundedCents":990,"feeCents":null}]'::jsonb,
  'vendas por plano: estorno não conta como venda; teste, expirado e dono ficam de fora; sem taxa informada');
reset role;
insert into public.platform_settings (key, value) values ('validapay_fee', '{"fixedCents": 50, "pct": 1}');
select tests.login('00000000-0000-4000-8000-0000000063f1', true);
select is(public.admin_event_funnel(2) -> 'sales' -> 0 -> 'feeCents', '80'::jsonb, 'com a taxa informada: 50 fixos mais 1% de 29,90');
reset role;

select * from finish();
rollback;
