-- pgTAP · link que entra já logado nas mensagens ao anfitrião: só com opt-in e flag, uso único, 24 h, só caminhos do site.
begin;
select no_plan();

insert into public.feature_flags (key, enabled) values ('login_whatsapp', true) on conflict (key) do update set enabled = true;
insert into auth.users (id, aud, role, email, is_anonymous) values
  ('00000000-0000-4000-8000-0000000056a1', 'authenticated', 'authenticated', 'host56@test.local', false),
  ('00000000-0000-4000-8000-0000000056a2', 'authenticated', 'authenticated', 'semoptin56@test.local', false);
insert into public.profiles (id, display_name) select id, 'Pessoa' from auth.users where email like '%56@test.local' on conflict (id) do nothing;
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000056a1', '5565911115656', now());
insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, start_at) values
  ('00000000-0000-4000-8000-0000000056e1', 'Festa', 'festa', '00000000-0000-4000-8000-0000000056a1', 'Host', 6, 10, 10, now() + interval '5 days'),
  ('00000000-0000-4000-8000-0000000056e2', 'Festa 2', 'festa', '00000000-0000-4000-8000-0000000056a2', 'Host', 6, 10, 10, now() + interval '5 days');
insert into public.host_outbox (user_id, event_id, kind, send_after) values
  ('00000000-0000-4000-8000-0000000056a1', '00000000-0000-4000-8000-0000000056e1', 'teste_link', now()),
  ('00000000-0000-4000-8000-0000000056a2', '00000000-0000-4000-8000-0000000056e2', 'teste_link', now());
select id as ob1 from public.host_outbox where user_id = '00000000-0000-4000-8000-0000000056a1' and kind = 'teste_link' \gset
select id as ob2 from public.host_outbox where user_id = '00000000-0000-4000-8000-0000000056a2' and kind = 'teste_link' \gset

-- ===================================================== privilégios
select ok(not has_table_privilege('authenticated', 'public.host_login_links', 'select'), 'cliente não lê as chaves');
select ok(not has_function_privilege('authenticated', 'public.host_link_consume(text)', 'execute'), 'cliente não gasta chave direto');
select ok(not has_function_privilege('anon', 'public.host_link_mint(bigint, text, text)', 'execute'), 'anônimo não cria chave');

-- ===================================================== criar
select ok(public.host_link_mint(:ob1, repeat('a', 64), '/painel/00000000-0000-4000-8000-0000000056e1/qr?utm_source=whatsapp'), 'com opt-in: cria');
select ok(not public.host_link_mint(:ob2, repeat('b', 64), '/painel/x/qr'), 'sem opt-in: não cria');
select ok(not public.host_link_mint(:ob1, repeat('c', 64), '//mal.com/painel'), 'caminho de fora: não cria');
select ok(not public.host_link_mint(:ob1, repeat('c', 64), '/conta'), 'só telas do anfitrião');
select ok((select expires_at between now() + interval '23 hours 59 minutes' and now() + interval '24 hours' from public.host_login_links where token_hash = repeat('a', 64)), 'vale 24 h');

-- ===================================================== gastar
select is(public.host_link_consume(repeat('a', 64)) - 'userId', '{"status":"ok","path":"/painel/00000000-0000-4000-8000-0000000056e1/qr?utm_source=whatsapp"}'::jsonb, 'primeira vez entra');
select is(public.host_link_consume(repeat('a', 64)) ->> 'status', 'usado', 'segunda vez não');
select is(public.host_link_consume(repeat('f', 64)), '{"status":"invalido"}'::jsonb, 'chave desconhecida');
select is((select count(*)::int from public.audit_logs where action = 'auth.link_whatsapp' and actor_id = '00000000-0000-4000-8000-0000000056a1'), 1, 'entrada registrada');

-- vencida
select public.host_link_mint(:ob1, repeat('d', 64), '/eventos');
update public.host_login_links set expires_at = now() - interval '1 minute' where token_hash = repeat('d', 64);
select is(public.host_link_consume(repeat('d', 64)), '{"status":"expirado","path":"/eventos"}'::jsonb, 'vencida: pede para entrar de novo');

-- saiu (SAIR) depois de receber: a chave não entra mais
select public.host_link_mint(:ob1, repeat('e', 64), '/eventos');
select public.host_whatsapp_apply_event('optin.revoked', '00000000-0000-4000-8000-0000000056a1', null, now() + interval '1 second');
select is(public.host_link_consume(repeat('e', 64)) ->> 'status', 'expirado', 'quem saiu não entra pelo link');

-- flag desligada: não cria
update public.feature_flags set enabled = false where key = 'login_whatsapp';
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000056a1', '5565911115656', now() + interval '2 seconds');
select ok(not public.host_link_mint(:ob1, repeat('9', 64), '/eventos'), 'flag desligada: sem link logado');

select * from finish();
rollback;
