-- pgTAP · Tela Régua no Master: só o master lê e liga/desliga; números por etapa (receberam, compraram depois, SAIR depois);
-- etapa desligada faz a mensagem nova nascer cancelada e cancela as pendentes; nada é enviado; teste fica de fora.
begin;
select no_plan();

create schema tests;
create function tests.login(p_user uuid, p_role text default null) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated', 'is_anonymous', false, 'aal', 'aal1',
    'app_metadata', case when p_role is not null then json_build_object('role', p_role) else '{}'::json end)::text, true);
  set local role authenticated;
end $$;
grant usage on schema tests to authenticated;
grant execute on all functions in schema tests to authenticated;
create function tests.step(p jsonb, p_kind text) returns jsonb language sql as $$
  select s from jsonb_array_elements(p -> 'steps') s where s ->> 'kind' = p_kind
$$;
grant execute on function tests.step(jsonb, text) to authenticated;

insert into auth.users (id, aud, role, email, is_anonymous, raw_app_meta_data) values
  ('00000000-0000-4000-8000-0000000059a1', 'authenticated', 'authenticated', 'master59@test.local', false, '{"provider":"google"}'),
  ('00000000-0000-4000-8000-0000000059a2', 'authenticated', 'authenticated', 'support59@test.local', false, '{"provider":"email"}'),
  ('00000000-0000-4000-8000-0000000059b1', 'authenticated', 'authenticated', 'ana59@test.local', false, '{"provider":"google"}'),
  ('00000000-0000-4000-8000-0000000059b2', 'authenticated', 'authenticated', 'bruno59@test.local', false, '{"provider":"email"}'),
  ('00000000-0000-4000-8000-0000000059b3', 'authenticated', 'authenticated', 'carla59@test.local', false, '{"provider":"email"}'),
  ('00000000-0000-4000-8000-0000000059b4', 'authenticated', 'authenticated', 'teste59@test.local', false, '{"provider":"email"}');
insert into public.profiles (id, display_name) select id, 'Pessoa 59' from auth.users where email like '%59@test.local' on conflict (id) do nothing;
update public.profiles set is_test = true where id = '00000000-0000-4000-8000-0000000059b4';
insert into public.platform_roles (user_id, role) values
  ('00000000-0000-4000-8000-0000000059a1', 'master'), ('00000000-0000-4000-8000-0000000059a2', 'support');

-- Bruno confirmou o WhatsApp antes e mandou SAIR depois de receber
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000059b2', '5565922225959', now() - interval '3 days');
select public.host_whatsapp_apply_event('optin.revoked', '00000000-0000-4000-8000-0000000059b2', null, now() - interval '1 hour');

insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, start_at) values
  ('00000000-0000-4000-8000-0000000059e1', 'Casamento R59', 'casamento', '00000000-0000-4000-8000-0000000059b1', 'Ana', 6, 10, 10, now() + interval '5 days'),
  ('00000000-0000-4000-8000-0000000059e2', 'Aniversário R59', 'aniversario', '00000000-0000-4000-8000-0000000059b2', 'Bruno', 6, 10, 10, now() + interval '2 days'),
  ('00000000-0000-4000-8000-0000000059e3', 'Formatura R59', 'formatura', '00000000-0000-4000-8000-0000000059b3', 'Carla', 6, 10, 10, now() + interval '3 days'),
  ('00000000-0000-4000-8000-0000000059e4', 'Teste R59', 'outro', '00000000-0000-4000-8000-0000000059b4', 'Teste', 6, 10, 10, now()),
  ('00000000-0000-4000-8000-0000000059e5', 'Chá R59', 'outro', '00000000-0000-4000-8000-0000000059b3', 'Carla', 6, 10, 10, now() + interval '4 days');
delete from public.host_outbox where user_id::text like '00000000-0000-4000-8000-0000000059%';
delete from public.feature_flags where key like 'regua.%';

-- ativ_3d: Ana recebeu e pagou depois; Bruno recebeu e pediu SAIR; teste recebeu (não conta); Carla está na fila
insert into public.host_outbox (user_id, event_id, kind, status, send_after, sent_at) values
  ('00000000-0000-4000-8000-0000000059b1', '00000000-0000-4000-8000-0000000059e1', 'ativ_3d', 'enviado', now() - interval '2 hours', now() - interval '2 hours'),
  ('00000000-0000-4000-8000-0000000059b2', '00000000-0000-4000-8000-0000000059e2', 'ativ_3d', 'enviado', now() - interval '2 hours', now() - interval '2 hours'),
  ('00000000-0000-4000-8000-0000000059b4', '00000000-0000-4000-8000-0000000059e4', 'ativ_3d', 'enviado', now() - interval '2 hours', now() - interval '2 hours'),
  ('00000000-0000-4000-8000-0000000059b3', '00000000-0000-4000-8000-0000000059e3', 'ativ_3d', 'pendente', now() + interval '1 hour', null),
  ('00000000-0000-4000-8000-0000000059b1', '00000000-0000-4000-8000-0000000059e1', 'ativ_vespera', 'enviado', now() - interval '40 days', now() - interval '40 days');
insert into public.payment_orders (event_id, host_id, plan_code, amount_cents, status, provider_env, idempotency_key, paid_at) values
  ('00000000-0000-4000-8000-0000000059e1', '00000000-0000-4000-8000-0000000059b1', 'ate150', 2990, 'pago', 'sandbox', gen_random_uuid(), now() - interval '1 hour');

-- ===================================================== permissão
select ok(not has_function_privilege('anon', 'public.admin_regua(int)', 'execute'), 'anônimo não lê a régua');
select ok(not has_function_privilege('anon', 'public.admin_regua_set(text, boolean, text)', 'execute'), 'anônimo não liga/desliga');
select ok(not has_function_privilege('authenticated', 'public.regua_etapa_ligada(text)', 'execute'), 'regua_etapa_ligada é interna');
select tests.login('00000000-0000-4000-8000-0000000059a2', 'support');
select throws_ok($$select public.admin_regua()$$, 'MM004', null, 'support não lê a régua');
select throws_ok($$select public.admin_regua_set('ativ_3d', false, 'motivo de teste longo')$$, 'MM004', null, 'support não desliga etapa');
reset role;
select tests.login('00000000-0000-4000-8000-0000000059b1');
select throws_ok($$select public.admin_regua()$$, 'MM004', null, 'anfitrião não lê a régua');
reset role;

-- ===================================================== números
select tests.login('00000000-0000-4000-8000-0000000059a1', 'master');
create temp table r as select public.admin_regua(30) as j;
reset role;
select is((select jsonb_array_length(j -> 'steps') >= 7 from r), true, 'lista as 7 etapas conhecidas');
select is((select (j -> 'steps' -> 0 ->> 'kind') from r), 'ativ_criado', 'ordem da tela começa por Câmera pronta');
select is((select tests.step(j, 'ativ_3d') ->> 'enabled' from r), 'true', 'sem linha = etapa ligada');
select ok((select (tests.step(j, 'ativ_3d') ->> 'sent')::int >= 2 from r), 'conta os envios');
select is((select count(*)::int from public.host_outbox o where o.kind = 'ativ_3d' and o.status = 'enviado'
             and o.user_id::text like '00000000-0000-4000-8000-0000000059%'), 3, 'base de teste: 3 enviados (1 é de teste)');
select is((select (tests.step(j, 'ativ_3d') ->> 'sent')::int from r) - (select count(*)::int from public.host_outbox o join public.events e on e.id = o.event_id
             left join public.profiles p on p.id = o.user_id where o.kind = 'ativ_3d' and o.status = 'enviado' and o.sent_at >= now() - interval '30 days'
             and not coalesce(e.is_test, false) and not coalesce(p.is_test, false) and o.user_id::text not like '00000000-0000-4000-8000-0000000059%'), 2,
          'perfil de teste fica de fora');
select ok((select (tests.step(j, 'ativ_3d') ->> 'bought')::int >= 1 from r), 'Ana pagou depois: conta como comprou');
select ok((select (tests.step(j, 'ativ_3d') ->> 'sair')::int >= 1 from r), 'Bruno pediu SAIR depois: conta');
select ok((select (tests.step(j, 'ativ_3d') ->> 'pending')::int >= 1 from r), 'Carla na fila');
drop table r;
select tests.login('00000000-0000-4000-8000-0000000059a1', 'master');
create temp table r7 as select public.admin_regua(7) as j;
create temp table rall as select public.admin_regua(null) as j;
select ok((select (tests.step(j, 'ativ_vespera') ->> 'sent')::int from rall) > (select (tests.step(j, 'ativ_vespera') ->> 'sent')::int from r7),
          'período: envio de 40 dias atrás só entra em "desde o começo"');
select throws_ok($$select public.admin_regua(0)$$, 'MM005', null, 'período inválido');

-- ===================================================== liga/desliga
select throws_ok($$select public.admin_regua_set('ativ_3d', false, 'curto')$$, 'MM011', null, 'pede motivo');
select throws_ok($$select public.admin_regua_set('nao_existe_59', false, 'motivo de teste longo')$$, 'MM005', null, 'etapa desconhecida');
select throws_ok($$select public.admin_regua_set('ATIV; drop', false, 'motivo de teste longo')$$, 'MM005', null, 'nome inválido');
select is((public.admin_regua_set('ativ_3d', false, 'Pausar a etapa para teste') ->> 'cancelled')::int >= 1, true, 'desligar cancela as pendentes');
reset role;
select is((select status || ':' || last_error from public.host_outbox where user_id = '00000000-0000-4000-8000-0000000059b3' and kind = 'ativ_3d'),
          'cancelado:etapa_desligada', 'a pendente da Carla foi cancelada, não enviada');
select is((select count(*)::int from public.host_outbox where user_id::text like '00000000-0000-4000-8000-0000000059%' and status = 'enviado'), 4,
          'nada novo foi enviado');
select ok(exists (select 1 from public.feature_flags where key = 'regua.' || 'ativ_3d' and not enabled), 'chave gravada em feature_flags');

-- mensagem nova de etapa desligada já nasce cancelada
insert into public.host_outbox (user_id, event_id, kind, send_after)
  values ('00000000-0000-4000-8000-0000000059b3', '00000000-0000-4000-8000-0000000059e3', 'ativ_vespera', now());
select is((select status from public.host_outbox where user_id = '00000000-0000-4000-8000-0000000059b3' and kind = 'ativ_vespera'), 'pendente',
          'etapa ligada: entra na fila normalmente');
insert into public.host_outbox (user_id, event_id, order_id, kind, send_after)
  select '00000000-0000-4000-8000-0000000059b3', '00000000-0000-4000-8000-0000000059e5', null, 'ativ_3d', now();
select is((select status || ':' || last_error from public.host_outbox where user_id = '00000000-0000-4000-8000-0000000059b3'
           and event_id = '00000000-0000-4000-8000-0000000059e5' and kind = 'ativ_3d'), 'cancelado:etapa_desligada', 'etapa desligada: nasce cancelada');

-- religar: só as novas entram; as canceladas não voltam
select tests.login('00000000-0000-4000-8000-0000000059a1', 'master');
select is((public.admin_regua_set('ativ_3d', true, 'Voltar a etapa depois do teste') ->> 'cancelled')::int, 0, 'religar não mexe na fila');
select is((select tests.step(public.admin_regua(30), 'ativ_3d') ->> 'enabled'), 'true', 'tela mostra ligada');
reset role;
select is((select status from public.host_outbox where user_id = '00000000-0000-4000-8000-0000000059b3' and kind = 'ativ_3d'
           and event_id = '00000000-0000-4000-8000-0000000059e3'), 'cancelado', 'cancelada continua cancelada');
select ok(exists (select 1 from public.audit_logs a where a.at > now() - interval '1 minute'
                  and a::text like '%regua.ativ_3d%'), 'mudança entra na auditoria');

select * from finish();
rollback;
