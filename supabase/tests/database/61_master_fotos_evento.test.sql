-- pgTAP · Master vê as fotos de qualquer festa: só o master chama a RPC e assina URL no Storage, vê fotos ocultas e
-- removidas, de evento ainda não revelado, sem ser anfitrião; envio inacabado e foto apagada ficam de fora; abrir fica na trilha.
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
  ('00000000-0000-4000-8000-0000000061a1', 'authenticated', 'authenticated', 'master61@test.local', false, '{"provider":"google"}'),
  ('00000000-0000-4000-8000-0000000061a2', 'authenticated', 'authenticated', 'support61@test.local', false, '{"provider":"email"}'),
  ('00000000-0000-4000-8000-0000000061b1', 'authenticated', 'authenticated', 'host61@test.local', false, '{"provider":"google"}'),
  ('00000000-0000-4000-8000-0000000061b2', 'authenticated', 'authenticated', 'outro61@test.local', false, '{"provider":"google"}');
insert into public.profiles (id, display_name) select id, 'Pessoa 61' from auth.users where email like '%61@test.local' on conflict (id) do nothing;
insert into public.platform_roles (user_id, role) values
  ('00000000-0000-4000-8000-0000000061a1', 'master'), ('00000000-0000-4000-8000-0000000061a2', 'support');

insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, start_at) values
  ('00000000-0000-4000-8000-0000000061e1', 'Festa Fotos61', 'aniversario', '00000000-0000-4000-8000-0000000061b1', 'Host', 6, 10, 10, now());

insert into public.photos (id, event_id, author_id, author_name, status, upload_status, storage_path, created_at, deleted_at) values
  ('00000000-0000-4000-8000-0000000061f1', '00000000-0000-4000-8000-0000000061e1', '00000000-0000-4000-8000-0000000061b1', 'Ana', 'visivel', 'pronta',
   '00000000-0000-4000-8000-0000000061e1/00000000-0000-4000-8000-0000000061f1', now() - interval '3 minutes', null),
  ('00000000-0000-4000-8000-0000000061f2', '00000000-0000-4000-8000-0000000061e1', '00000000-0000-4000-8000-0000000061b1', 'Bia', 'oculta', 'pronta',
   '00000000-0000-4000-8000-0000000061e1/00000000-0000-4000-8000-0000000061f2', now() - interval '2 minutes', null),
  ('00000000-0000-4000-8000-0000000061f3', '00000000-0000-4000-8000-0000000061e1', '00000000-0000-4000-8000-0000000061b1', 'Caio', 'removida', 'pronta',
   '00000000-0000-4000-8000-0000000061e1/00000000-0000-4000-8000-0000000061f3', now() - interval '1 minute', null),
  ('00000000-0000-4000-8000-0000000061f4', '00000000-0000-4000-8000-0000000061e1', '00000000-0000-4000-8000-0000000061b1', 'Duda', 'visivel', 'enviando',
   '00000000-0000-4000-8000-0000000061e1/00000000-0000-4000-8000-0000000061f4', now(), null),
  ('00000000-0000-4000-8000-0000000061f5', '00000000-0000-4000-8000-0000000061e1', '00000000-0000-4000-8000-0000000061b1', 'Edu', 'visivel', 'pronta',
   '00000000-0000-4000-8000-0000000061e1/00000000-0000-4000-8000-0000000061f5', now(), now());
insert into storage.objects (bucket_id, name) values
  ('event-photos', '00000000-0000-4000-8000-0000000061e1/00000000-0000-4000-8000-0000000061f1'),
  ('event-photos', '00000000-0000-4000-8000-0000000061e1/00000000-0000-4000-8000-0000000061f2');

-- ===================================================== permissão
select ok(not has_function_privilege('anon', 'public.admin_event_photos(uuid, int, int)', 'execute'), 'anônimo não chama');
select tests.login('00000000-0000-4000-8000-0000000061a2', 'support');
select throws_ok($$select public.admin_event_photos('00000000-0000-4000-8000-0000000061e1')$$, 'MM004', null, 'support não vê fotos');
select is((select count(*)::int from storage.objects where bucket_id = 'event-photos' and name like '00000000-0000-4000-8000-0000000061e1/%'), 0, 'support não lê objetos do Storage');
reset role;
select tests.login('00000000-0000-4000-8000-0000000061b2', 'master');
select throws_ok($$select public.admin_event_photos('00000000-0000-4000-8000-0000000061e1')$$, 'MM004', null, 'papel forjado no token não basta');
select is((select count(*)::int from storage.objects where bucket_id = 'event-photos' and name like '00000000-0000-4000-8000-0000000061e1/%'), 0, 'quem não é da festa não lê objetos');
reset role;

-- ===================================================== o master
select tests.login('00000000-0000-4000-8000-0000000061a1', 'master');
select throws_ok($$select public.admin_event_photos('00000000-0000-4000-8000-00000000dead')$$, 'MM005', null, 'evento inexistente');
select is((public.admin_event_photos('00000000-0000-4000-8000-0000000061e1') ->> 'total')::int, 3, 'conta as 3 prontas e não apagadas');
select is((public.admin_event_photos('00000000-0000-4000-8000-0000000061e1') -> 'photos' -> 0 ->> 'author'), 'Caio', 'mais nova primeiro, inclusive removida');
select is((public.admin_event_photos('00000000-0000-4000-8000-0000000061e1') -> 'counts' ->> 'oculta')::int, 1, 'conta ocultas');
select is(jsonb_array_length(public.admin_event_photos('00000000-0000-4000-8000-0000000061e1', 2, 2) -> 'photos'), 1, 'paginação: segunda página tem 1');
select is((public.admin_event_photos('00000000-0000-4000-8000-0000000061e1', 2, 2) -> 'photos' -> 0 ->> 'author'), 'Ana', 'paginação: a mais antiga por último');
select is((public.admin_event_photos('00000000-0000-4000-8000-0000000061e1') -> 'event' ->> 'revealedAt'), null, 'evento ainda não revelado e o master vê mesmo assim');
select is((select count(*)::int from storage.objects where bucket_id = 'event-photos' and name like '00000000-0000-4000-8000-0000000061e1/%'), 2, 'master lê os objetos do Storage (assina URL)');
reset role;
select ok((select count(*) from public.audit_logs where action = 'view.event_photos' and event_id = '00000000-0000-4000-8000-0000000061e1') >= 1, 'abertura fica na trilha');
select * from finish();
rollback;
