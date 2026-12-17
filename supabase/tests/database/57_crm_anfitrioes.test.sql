-- pgTAP · CRM dos anfitriões no Master (só leitura): só o master lê (telefone é dado pessoal), filtros e contagens batem,
-- e a ficha junta eventos com plano e oferta, mensagens da régua e pagamentos. Evento e perfil de teste ficam de fora da lista.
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

insert into auth.users (id, aud, role, email, is_anonymous, raw_app_meta_data) values
  ('00000000-0000-4000-8000-0000000057a1', 'authenticated', 'authenticated', 'master57@test.local', false, '{"provider":"google"}'),
  ('00000000-0000-4000-8000-0000000057a2', 'authenticated', 'authenticated', 'support57@test.local', false, '{"provider":"email"}'),
  ('00000000-0000-4000-8000-0000000057a3', 'authenticated', 'authenticated', 'auditor57@test.local', false, '{"provider":"email"}'),
  ('00000000-0000-4000-8000-0000000057b1', 'authenticated', 'authenticated', 'ana57@test.local', false, '{"provider":"google"}'),
  ('00000000-0000-4000-8000-0000000057b2', 'authenticated', 'authenticated', 'bruno57@test.local', false, '{"provider":"email"}'),
  ('00000000-0000-4000-8000-0000000057b3', 'authenticated', 'authenticated', 'carla57@test.local', false, '{"provider":"email"}'),
  ('00000000-0000-4000-8000-0000000057b4', 'authenticated', 'authenticated', 'teste57@test.local', false, '{"provider":"email"}');
insert into public.profiles (id, display_name) select id, 'Pessoa 57' from auth.users where email like '%57@test.local' on conflict (id) do nothing;
update public.profiles set display_name = 'Ana CRM57' where id = '00000000-0000-4000-8000-0000000057b1';
update public.profiles set display_name = 'Bruno CRM57' where id = '00000000-0000-4000-8000-0000000057b2';
update public.profiles set display_name = 'Carla CRM57' where id = '00000000-0000-4000-8000-0000000057b3';
update public.profiles set display_name = 'Teste CRM57', is_test = true where id = '00000000-0000-4000-8000-0000000057b4';
insert into public.platform_roles (user_id, role) values
  ('00000000-0000-4000-8000-0000000057a1', 'master'), ('00000000-0000-4000-8000-0000000057a2', 'support'), ('00000000-0000-4000-8000-0000000057a3', 'auditor');

-- Ana: WhatsApp confirmado e caixa de ofertas marcada; Bruno: mandou SAIR; Carla: nunca confirmou, pagou um plano
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000057b1', '5565911115757', now());
insert into public.user_contact_phone (user_id, phone, marketing_optin, marketing_optin_at, privacy_version)
  values ('00000000-0000-4000-8000-0000000057b1', '5565911115757', true, now(), '2026-12-09-v5');
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000057b2', '5565922225757', now() - interval '2 days');
select public.host_whatsapp_apply_event('optin.revoked', '00000000-0000-4000-8000-0000000057b2', null, now() - interval '1 day');

insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, start_at) values
  ('00000000-0000-4000-8000-0000000057e1', 'Casamento CRM57', 'casamento', '00000000-0000-4000-8000-0000000057b1', 'Ana', 6, 10, 10, now() + interval '5 days'),
  ('00000000-0000-4000-8000-0000000057e2', 'Aniversário CRM57', 'aniversario', '00000000-0000-4000-8000-0000000057b2', 'Bruno', 6, 10, 10, now() + interval '2 days'),
  ('00000000-0000-4000-8000-0000000057e3', 'Formatura CRM57', 'formatura', '00000000-0000-4000-8000-0000000057b3', 'Carla', 6, 10, 10, now() - interval '3 days'),
  ('00000000-0000-4000-8000-0000000057e4', 'Teste CRM57', 'outro', '00000000-0000-4000-8000-0000000057b4', 'Teste', 6, 10, 10, now());
insert into public.upgrade_offers (event_id, kind, percent, expires_at) values
  ('00000000-0000-4000-8000-0000000057e1', 'boas_vindas', 20, now() + interval '72 hours'),
  ('00000000-0000-4000-8000-0000000057e2', 'boas_vindas', 20, now() - interval '1 hour');
delete from public.host_outbox where user_id::text like '00000000-0000-4000-8000-0000000057%';
insert into public.host_outbox (user_id, event_id, kind, status, send_after, sent_at) values
  ('00000000-0000-4000-8000-0000000057b1', '00000000-0000-4000-8000-0000000057e1', 'ativ_3d', 'enviado', now() - interval '1 hour', now() - interval '1 hour');
insert into public.payment_orders (event_id, host_id, plan_code, amount_cents, status, provider_env, idempotency_key, paid_at) values
  ('00000000-0000-4000-8000-0000000057e3', '00000000-0000-4000-8000-0000000057b3', 'ate150', 2990, 'pago', 'sandbox', gen_random_uuid(), now());

-- ===================================================== permissão: só o master (telefone é dado pessoal)
select ok(not has_function_privilege('anon', 'public.admin_crm_hosts(int, int, text, text)', 'execute'), 'anônimo não chama a lista');
select ok(not has_function_privilege('anon', 'public.admin_crm_host(uuid)', 'execute'), 'anônimo não chama a ficha');
select tests.login('00000000-0000-4000-8000-0000000057a2', 'support');
select throws_ok($$select public.admin_crm_hosts()$$, 'MM004', null, 'support não lê o CRM');
select throws_ok($$select public.admin_crm_host('00000000-0000-4000-8000-0000000057b1')$$, 'MM004', null, 'support não lê a ficha');
reset role;
select tests.login('00000000-0000-4000-8000-0000000057a3', 'auditor');
select throws_ok($$select public.admin_crm_hosts()$$, 'MM004', null, 'auditor não lê o CRM');
reset role;
select tests.login('00000000-0000-4000-8000-0000000057b1', 'master');
-- (o anfitrião até forja o papel no token, mas não está em platform_roles)
select throws_ok($$select public.admin_crm_hosts()$$, 'MM004', null, 'anfitrião não lê o CRM');
reset role;

-- ===================================================== lista (o master)
select tests.login('00000000-0000-4000-8000-0000000057a1', 'master');
select throws_ok($$select public.admin_crm_hosts(25, 0, null, 'qualquer')$$, 'MM005', null, 'filtro desconhecido é recusado');
select is((public.admin_crm_hosts(25, 0, 'CRM57') -> 'summary')::jsonb,
  '{"total":3,"whatsapp":1,"sem_whatsapp":1,"saiu":1,"ofertas":1,"oferta_ativa":1,"pagantes":1,"gratis":2}'::jsonb,
  'contagens dos filtros (perfil de teste fora)');
select is((select array_agg(i ->> 'name' order by i ->> 'name') from jsonb_array_elements(public.admin_crm_hosts(25, 0, 'CRM57', 'whatsapp') -> 'items') i),
  array['Ana CRM57'], 'filtro WhatsApp confirmado');
select is((select array_agg(i ->> 'name') from jsonb_array_elements(public.admin_crm_hosts(25, 0, 'CRM57', 'saiu') -> 'items') i),
  array['Bruno CRM57'], 'filtro SAIR');
select is((select array_agg(i ->> 'name') from jsonb_array_elements(public.admin_crm_hosts(25, 0, 'CRM57', 'pagantes') -> 'items') i),
  array['Carla CRM57'], 'filtro pagantes');
select is((select array_agg(i ->> 'name') from jsonb_array_elements(public.admin_crm_hosts(25, 0, '9111-15757') -> 'items') i),
  array['Ana CRM57'], 'busca pelo telefone, com pontuação');

select public.admin_crm_hosts(25, 0, 'Ana CRM57') -> 'items' -> 0 as ana \gset
select is(:'ana'::jsonb -> 'whatsapp' ->> 'state', 'confirmado', 'Ana: WhatsApp confirmado');
select is(:'ana'::jsonb -> 'whatsapp' ->> 'phone', '5565911115757', 'master vê o telefone');
select is(:'ana'::jsonb -> 'offersOptin' ->> 'on', 'true', 'Ana: caixa de ofertas marcada');
select is(:'ana'::jsonb -> 'offer' ->> 'state', 'ativa', 'Ana: presente valendo');
select is(:'ana'::jsonb -> 'offer' ->> 'kind', 'boas_vindas', 'Ana: tipo do desconto');
select is((:'ana'::jsonb -> 'messages' ->> 'sent')::int, 1, 'Ana: uma mensagem da régua enviada');
select is(:'ana'::jsonb -> 'messages' ->> 'lastKind', 'ativ_3d', 'Ana: última mensagem');
select is(:'ana'::jsonb -> 'lastEvent' ->> 'source', 'gratis', 'Ana: evento no grátis');

select public.admin_crm_hosts(25, 0, 'Bruno CRM57') -> 'items' -> 0 as bruno \gset
select is(:'bruno'::jsonb -> 'whatsapp' ->> 'phone', null, 'SAIR apaga o telefone');
select is(:'bruno'::jsonb -> 'offer' ->> 'state', 'vencida', 'Bruno: desconto vencido');
select is((public.admin_crm_hosts(25, 0, 'Carla CRM57') -> 'items' -> 0 -> 'payments' ->> 'paidCents')::int, 2990, 'Carla: total pago');
select is(jsonb_array_length(public.admin_crm_hosts(25, 0, 'Teste CRM57') -> 'items'), 0, 'perfil de teste não aparece');

-- ===================================================== ficha
select public.admin_crm_host('00000000-0000-4000-8000-0000000057b1') as ficha \gset
select is(:'ficha'::jsonb ->> 'name', 'Ana CRM57', 'ficha: nome');
select is(jsonb_array_length(:'ficha'::jsonb -> 'events'), 1, 'ficha: eventos');
select is(:'ficha'::jsonb -> 'events' -> 0 -> 'offer' ->> 'percent', '20', 'ficha: oferta do evento');
select is(:'ficha'::jsonb -> 'messages' -> 0 ->> 'kind', 'ativ_3d', 'ficha: mensagens');
select is(jsonb_array_length(public.admin_crm_host('00000000-0000-4000-8000-0000000057b3') -> 'payments'), 1, 'ficha: pagamentos');
select throws_ok($$select public.admin_crm_host('00000000-0000-4000-8000-0000000057a2')$$, 'MM005', null, 'quem nunca criou evento não tem ficha');
reset role;

select * from finish();
rollback;
