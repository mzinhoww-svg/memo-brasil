-- pgTAP · régua de ofertas, texto 1: o presente de boas-vindas agenda UM WhatsApp de oferta 10 min depois.
-- Só sai com a caixa de ofertas marcada, com o presente valendo (e 2 h de folga), sem outra oferta nos últimos 3 dias e das 9h às 20h
-- de Brasília; fora da janela espera a próxima manhã. Avisos de serviço saem antes da oferta.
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

update public.platform_settings set value = to_jsonb('sandbox'::text) where key = 'payments_env';
insert into public.feature_flags (key, enabled) values ('whatsapp_avisos', true) on conflict (key) do update set enabled = true;

-- a1: avisos + ofertas; a2: avisos, sem ofertas
insert into auth.users (id, aud, role, email, is_anonymous) values
  ('00000000-0000-4000-8000-0000000058a1', 'authenticated', 'authenticated', 'host58@test.local', false),
  ('00000000-0000-4000-8000-0000000058a2', 'authenticated', 'authenticated', 'semofertas58@test.local', false);
insert into public.profiles (id, display_name) values ('00000000-0000-4000-8000-0000000058a1', 'Ana Souza'), ('00000000-0000-4000-8000-0000000058a2', 'Beto')
  on conflict (id) do update set display_name = excluded.display_name;
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000058a1', '5565911115858', now());
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000058a2', '5565922225858', now());
insert into public.user_contact_phone (user_id, phone, marketing_optin, marketing_optin_at, privacy_version) values
  ('00000000-0000-4000-8000-0000000058a1', '5565911115858', true, now(), '2026-12-09-v5'),
  ('00000000-0000-4000-8000-0000000058a2', '5565922225858', false, null, '2026-12-09-v5');

insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, start_at) values
  ('00000000-0000-4000-8000-0000000058e1', 'Festa da Ana', 'festa', '00000000-0000-4000-8000-0000000058a1', 'Ana', 6, 10, 10, now() + interval '10 days'),
  ('00000000-0000-4000-8000-0000000058e2', 'Festa do Beto', 'festa', '00000000-0000-4000-8000-0000000058a2', 'Beto', 6, 10, 10, now() + interval '10 days'),
  ('00000000-0000-4000-8000-0000000058e3', 'Outra da Ana', 'festa', '00000000-0000-4000-8000-0000000058a1', 'Ana', 6, 10, 10, now() + interval '10 days'),
  ('00000000-0000-4000-8000-0000000058e4', 'Ana em cima da hora', 'festa', '00000000-0000-4000-8000-0000000058a1', 'Ana', 6, 10, 10, now() + interval '10 days');
-- só os avisos deste teste (e só as ofertas) contam
update public.host_outbox set status = 'cancelado' where status = 'pendente';

-- ===================================================== janela das 9h às 20h de Brasília
select is(public.offer_window_next('2026-12-17 13:00:00+00'), null, '10h em Brasília: pode');
select is(public.offer_window_next('2026-12-17 22:59:00+00'), null, '19h59: ainda pode');
select is(public.offer_window_next('2026-12-17 23:00:00+00'), '2026-12-18 12:00:00+00'::timestamptz, '20h: só amanhã às 9h');
select is(public.offer_window_next('2026-12-18 02:30:00+00'), '2026-12-18 12:00:00+00'::timestamptz, '23h30: amanhã às 9h');
select is(public.offer_window_next('2026-12-17 10:00:00+00'), '2026-12-17 12:00:00+00'::timestamptz, '7h: hoje às 9h');

-- ===================================================== o presente agenda a oferta (uma vez)
select tests.login('00000000-0000-4000-8000-0000000058a1');
select public.claim_welcome_offer('00000000-0000-4000-8000-0000000058e1');
select public.claim_welcome_offer('00000000-0000-4000-8000-0000000058e1');
reset role;
select is((select count(*)::int from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000058e1' and kind = 'oferta_presente'), 1, 'uma oferta por evento');
select ok((select send_after between now() + interval '9 minutes' and now() + interval '10 minutes'
           from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000058e1' and kind = 'oferta_presente'), 'sai 10 min depois');
select is((select count(*)::int from public.host_claim_batch(10, 55)), 0, 'antes dos 10 min: nada sai');

-- ===================================================== vencidos os 10 min: sai (na janela) ou espera a manhã
update public.host_outbox set send_after = now() - interval '1 minute' where event_id = '00000000-0000-4000-8000-0000000058e1' and kind = 'oferta_presente';
create temp table claimed as select * from public.host_claim_batch(10, 55);
select ok(case when public.offer_window_next(now()) is null
               then (select count(*) = 1 and bool_and(kind = 'oferta_presente' and phone = '5565911115858' and host_name = 'Ana'
                                                     and offer_amount_cents = 1990 and offer_list_cents = 2990 and offer_expires_at > now() + interval '71 hours')
                     from claimed)
               else (select count(*) = 0 from claimed)
                    and (select status = 'pendente' and next_attempt_at = public.offer_window_next(now())
                         from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000058e1' and kind = 'oferta_presente')
          end, 'na janela sai com R$ 19,90 em vez de R$ 29,90; fora dela espera as 9h');

-- ===================================================== sem a caixa de ofertas: cancela
select tests.login('00000000-0000-4000-8000-0000000058a2');
select public.claim_welcome_offer('00000000-0000-4000-8000-0000000058e2');
reset role;
update public.host_outbox set send_after = now() - interval '1 minute' where event_id = '00000000-0000-4000-8000-0000000058e2';
select public.host_claim_batch(10, 55);
select is((select status || ':' || last_error from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000058e2' and kind = 'oferta_presente'),
          'cancelado:sem_autorizacao', 'sem ofertas marcadas: não sai');

-- ===================================================== no máximo 1 oferta a cada 3 dias
update public.host_outbox set status = 'enviado', sent_at = now() - interval '1 day'
 where event_id = '00000000-0000-4000-8000-0000000058e1' and kind = 'oferta_presente';
select tests.login('00000000-0000-4000-8000-0000000058a1');
select public.claim_welcome_offer('00000000-0000-4000-8000-0000000058e3');
reset role;
update public.host_outbox set send_after = now() - interval '1 minute' where event_id = '00000000-0000-4000-8000-0000000058e3';
select public.host_claim_batch(10, 55);
select is((select status || ':' || last_error from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000058e3' and kind = 'oferta_presente'),
          'cancelado:oferta_recente', 'outra oferta há 1 dia: não sai');

-- ===================================================== presente perto de vencer ou virou limite: não sai
update public.host_outbox set sent_at = now() - interval '4 days' where event_id = '00000000-0000-4000-8000-0000000058e1' and kind = 'oferta_presente';
select tests.login('00000000-0000-4000-8000-0000000058a1');
select public.claim_welcome_offer('00000000-0000-4000-8000-0000000058e4');
reset role;
update public.upgrade_offers set expires_at = now() + interval '1 hour' where event_id = '00000000-0000-4000-8000-0000000058e4';
update public.host_outbox set send_after = now() - interval '1 minute' where event_id = '00000000-0000-4000-8000-0000000058e4';
select public.host_claim_batch(10, 55);
select is((select status || ':' || last_error from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000058e4' and kind = 'oferta_presente'),
          'cancelado:pouco_tempo', 'falta menos de 2 h: não sai');

update public.host_outbox set status = 'pendente', last_error = null, next_attempt_at = now() - interval '1 minute'
 where event_id = '00000000-0000-4000-8000-0000000058e4' and kind = 'oferta_presente';
update public.upgrade_offers set expires_at = now() + interval '2 days', limit_reached_at = now() where event_id = '00000000-0000-4000-8000-0000000058e4';
select public.host_claim_batch(10, 55);
select is((select status || ':' || last_error from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000058e4' and kind = 'oferta_presente'),
          'cancelado:sem_oferta', 'virou oferta de limite: o aviso do limite já fala dela');

-- ===================================================== aviso de serviço passa na frente da oferta
update public.host_outbox set status = 'pendente', last_error = null, next_attempt_at = now() - interval '1 minute'
 where event_id = '00000000-0000-4000-8000-0000000058e4' and kind = 'oferta_presente';
update public.upgrade_offers set limit_reached_at = null where event_id = '00000000-0000-4000-8000-0000000058e4';
update public.host_outbox set status = 'pendente', last_error = null, send_after = now() - interval '1 minute', next_attempt_at = now() - interval '1 minute'
 where event_id = '00000000-0000-4000-8000-0000000058e4' and kind = 'ativ_criado';
select is((select kind from public.host_claim_batch(1, 55)), 'ativ_criado', 'com uma vaga, o aviso sai antes da oferta');

select * from finish();
rollback;
