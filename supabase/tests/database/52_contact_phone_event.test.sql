-- pgTAP · número guardado na conta: o evento de origem nunca fica vazio quando a pessoa já entrou em algum evento.
begin;
select no_plan();

insert into auth.users (id, email, is_anonymous) values
  ('00000000-0000-4000-8000-0000000052a1', 'host52@test.local', false),
  ('00000000-0000-4000-8000-0000000052a2', null, true),
  ('00000000-0000-4000-8000-0000000052a3', null, true),
  ('00000000-0000-4000-8000-0000000052a4', null, true);
insert into public.profiles (id) select id from auth.users where id::text like '00000000-0000-4000-8000-0000000052a%' on conflict do nothing;
insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, reveal_enabled) values
  ('00000000-0000-4000-8000-0000000052e1', 'Festa 52 A', 'festa', '00000000-0000-4000-8000-0000000052a1', 'Host 52', 6, 20, 10, false),
  ('00000000-0000-4000-8000-0000000052e2', 'Festa 52 B', 'festa', '00000000-0000-4000-8000-0000000052a1', 'Host 52', 6, 20, 10, false);
insert into public.participants (event_id, user_id, name, joined_at) values
  ('00000000-0000-4000-8000-0000000052e1', '00000000-0000-4000-8000-0000000052a2', 'Ana', now() - interval '2 hours'),
  ('00000000-0000-4000-8000-0000000052e2', '00000000-0000-4000-8000-0000000052a2', 'Ana', now() - interval '1 hour'),
  ('00000000-0000-4000-8000-0000000052e1', '00000000-0000-4000-8000-0000000052a3', 'Bia', now());

set local role authenticated;

-- sem p_event: usa o evento mais recente em que a pessoa entrou
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-8000-0000000052a2', 'role', 'authenticated')::text, true);
select lives_ok($$select public.save_my_phone('(65) 99999-0000', true)$$, 'guarda sem evento informado');
select is((select first_event_id from public.user_contact_phone), '00000000-0000-4000-8000-0000000052e2'::uuid, 'sem p_event: evento mais recente');

-- nova gravação não troca a origem
select lives_ok($$select public.save_my_phone('65 98888-7777', null, '00000000-0000-4000-8000-0000000052e1')$$, 'grava de novo com outro evento');
select is((select first_event_id from public.user_contact_phone), '00000000-0000-4000-8000-0000000052e2'::uuid, 'a origem continua a primeira');

-- p_event válido vale; inexistente cai no evento da participação
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-8000-0000000052a3', 'role', 'authenticated')::text, true);
select lives_ok($$select public.save_my_phone('65 97777-6666', false, '00000000-0000-4000-8000-000000005299')$$, 'evento inexistente não impede guardar');
select is((select first_event_id from public.user_contact_phone), '00000000-0000-4000-8000-0000000052e1'::uuid, 'evento inexistente: usa a participação');

-- sem nenhuma participação: guarda sem evento
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-8000-0000000052a4', 'role', 'authenticated')::text, true);
select lives_ok($$select public.save_my_phone('65 96666-5555')$$, 'guarda sem participação');
select is((select first_event_id from public.user_contact_phone), null, 'sem participação: sem evento');
reset role;

select * from finish();
rollback;
