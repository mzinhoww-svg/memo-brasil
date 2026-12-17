-- pgTAP · régua de ofertas, texto 2: o aviso da véspera leva o lembrete do presente (with_offer) só quando valem as regras do texto 1:
-- caixa de ofertas marcada, presente valendo, nenhuma oferta nos últimos 3 dias e das 9h às 20h de Brasília. Sem isso, sai o aviso comum.
-- O aviso que levou a oferta conta na regra dos 3 dias.
begin;
select no_plan();

create schema tests;
create function tests.login(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated', 'is_anonymous', false, 'app_metadata', '{}'::json)::text, true);
  set local role authenticated;
end $$;
grant usage on schema tests to authenticated;
grant execute on all functions in schema tests to authenticated;
-- deixa só o aviso da véspera do evento pronto para sair
create function tests.so_vespera(p_event uuid) returns void language sql as $$
  update public.host_outbox set status = 'cancelado' where status = 'pendente';
  update public.host_outbox set status = 'pendente', last_error = null, attempts = 0, with_offer = false,
         send_after = now() - interval '1 minute', next_attempt_at = now() - interval '1 minute'
   where event_id = p_event and kind = 'ativ_vespera';
$$;

update public.platform_settings set value = to_jsonb('sandbox'::text) where key = 'payments_env';
insert into public.feature_flags (key, enabled) values ('whatsapp_avisos', true) on conflict (key) do update set enabled = true;

-- a1: avisos + ofertas; a2: avisos, sem ofertas
insert into auth.users (id, aud, role, email, is_anonymous) values
  ('00000000-0000-4000-8000-0000000059a1', 'authenticated', 'authenticated', 'host59@test.local', false),
  ('00000000-0000-4000-8000-0000000059a2', 'authenticated', 'authenticated', 'semofertas59@test.local', false);
insert into public.profiles (id, display_name) values ('00000000-0000-4000-8000-0000000059a1', 'Ana Souza'), ('00000000-0000-4000-8000-0000000059a2', 'Beto')
  on conflict (id) do update set display_name = excluded.display_name;
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000059a1', '5565911115959', now());
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000059a2', '5565922225959', now());
insert into public.user_contact_phone (user_id, phone, marketing_optin, marketing_optin_at, privacy_version) values
  ('00000000-0000-4000-8000-0000000059a1', '5565911115959', true, now(), '2026-12-09-v5'),
  ('00000000-0000-4000-8000-0000000059a2', '5565922225959', false, null, '2026-12-09-v5');

insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, start_at) values
  ('00000000-0000-4000-8000-0000000059e1', 'Festa da Ana', 'festa', '00000000-0000-4000-8000-0000000059a1', 'Ana', 6, 10, 10, now() + interval '10 days'),
  ('00000000-0000-4000-8000-0000000059e2', 'Festa do Beto', 'festa', '00000000-0000-4000-8000-0000000059a2', 'Beto', 6, 10, 10, now() + interval '10 days'),
  ('00000000-0000-4000-8000-0000000059e3', 'Ana sem presente', 'festa', '00000000-0000-4000-8000-0000000059a1', 'Ana', 6, 10, 10, now() + interval '10 days'),
  ('00000000-0000-4000-8000-0000000059e4', 'Outra da Ana', 'festa', '00000000-0000-4000-8000-0000000059a1', 'Ana', 6, 10, 10, now() + interval '10 days');

select tests.login('00000000-0000-4000-8000-0000000059a1');
select public.claim_welcome_offer('00000000-0000-4000-8000-0000000059e1');
select public.claim_welcome_offer('00000000-0000-4000-8000-0000000059e4');
reset role;
select tests.login('00000000-0000-4000-8000-0000000059a2');
select public.claim_welcome_offer('00000000-0000-4000-8000-0000000059e2');
reset role;

select is((select count(*)::int from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000059e1' and kind = 'ativ_vespera'), 1,
          'o evento grátis tem o aviso da véspera agendado');

-- ===================================================== com tudo certo: a véspera leva o presente (na janela)
select tests.so_vespera('00000000-0000-4000-8000-0000000059e1');
create temp table c1 as select * from public.host_claim_batch(10, 55);
select ok(case when public.offer_window_next(now()) is null
               then (select count(*) = 1 and bool_and(kind = 'ativ_vespera' and offer_amount_cents = 1990 and offer_list_cents = 2990
                                                     and offer_expires_at > now() + interval '71 hours') from c1)
                    and (select with_offer from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000059e1' and kind = 'ativ_vespera')
               else (select count(*) = 1 and bool_and(kind = 'ativ_vespera' and offer_amount_cents is null) from c1)
                    and not (select with_offer from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000059e1' and kind = 'ativ_vespera')
          end, 'na janela leva R$ 19,90 em vez de R$ 29,90; fora dela sai o aviso comum');

-- ===================================================== sem a caixa de ofertas: aviso comum
select tests.so_vespera('00000000-0000-4000-8000-0000000059e2');
create temp table c2 as select * from public.host_claim_batch(10, 55);
select ok((select count(*) = 1 and bool_and(kind = 'ativ_vespera' and offer_amount_cents is null) from c2), 'sem ofertas marcadas: só o aviso');
select ok(not (select with_offer from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000059e2' and kind = 'ativ_vespera'), 'e fica sem marca');
select ok(not public.host_offer_eligible('00000000-0000-4000-8000-0000000059a2', '00000000-0000-4000-8000-0000000059e2', 0), 'Beto não pode receber oferta');

-- ===================================================== sem presente pedido: aviso comum
select tests.so_vespera('00000000-0000-4000-8000-0000000059e3');
create temp table c3 as select * from public.host_claim_batch(10, 55);
select ok((select count(*) = 1 and bool_and(kind = 'ativ_vespera' and offer_amount_cents is null) from c3), 'sem presente: só o aviso');

-- ===================================================== a véspera com oferta conta na regra dos 3 dias
update public.host_outbox set status = 'enviado', sent_at = now() - interval '1 day', with_offer = true
 where event_id = '00000000-0000-4000-8000-0000000059e1' and kind = 'ativ_vespera';
select ok(not public.host_offer_eligible('00000000-0000-4000-8000-0000000059a1', '00000000-0000-4000-8000-0000000059e4', 0),
          'véspera com presente há 1 dia: nada de outra oferta');
select tests.so_vespera('00000000-0000-4000-8000-0000000059e4');
create temp table c4 as select * from public.host_claim_batch(10, 55);
select ok((select count(*) = 1 and bool_and(kind = 'ativ_vespera' and offer_amount_cents is null) from c4), 'a outra véspera sai sem a oferta');

update public.host_outbox set status = 'cancelado' where status = 'pendente';
update public.host_outbox set status = 'pendente', last_error = null, send_after = now() - interval '1 minute', next_attempt_at = now() - interval '1 minute'
 where event_id = '00000000-0000-4000-8000-0000000059e4' and kind = 'oferta_presente';
select public.host_claim_batch(10, 55);
select is((select status || ':' || last_error from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000059e4' and kind = 'oferta_presente'),
          'cancelado:oferta_recente', 'o texto 1 também respeita a véspera com presente');

-- ===================================================== passados 3 dias, volta a poder (na janela)
update public.host_outbox set sent_at = now() - interval '4 days' where event_id = '00000000-0000-4000-8000-0000000059e1' and kind = 'ativ_vespera';
select is(public.host_offer_eligible('00000000-0000-4000-8000-0000000059a1', '00000000-0000-4000-8000-0000000059e4', 0),
          public.offer_window_next(now()) is null, 'depois de 3 dias pode de novo, no horário');

select * from finish();
rollback;
