-- pgTAP · régua, textos 3 e 4: quando o álbum revela, o anfitrião recebe o aviso "revelou" (serviço, com fotos e convidados) e,
-- 30 dias depois, a oferta de 15% no próximo evento (só com a caixa de ofertas, 1 a cada 3 dias, 9h às 20h, e se ainda não criou
-- outro evento). O desconto fica na conta e entra sozinho no próximo evento criado.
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
-- só o item pedido fica pronto para sair
create function tests.so(p_event uuid, p_kind text) returns void language sql as $$
  update public.host_outbox set status = 'cancelado' where status = 'pendente';
  update public.host_outbox set status = 'pendente', last_error = null, attempts = 0,
         send_after = now() - interval '1 minute', next_attempt_at = now() - interval '1 minute'
   where event_id = p_event and kind = p_kind;
$$;

update public.platform_settings set value = to_jsonb('sandbox'::text) where key = 'payments_env';
insert into public.feature_flags (key, enabled) values ('whatsapp_avisos', true) on conflict (key) do update set enabled = true;

-- a1: avisos + ofertas; a2: avisos, sem ofertas; a3: sem WhatsApp; g1: convidado
insert into auth.users (id, aud, role, email, is_anonymous) values
  ('00000000-0000-4000-8000-0000000060a1', 'authenticated', 'authenticated', 'host60@test.local', false),
  ('00000000-0000-4000-8000-0000000060a2', 'authenticated', 'authenticated', 'semofertas60@test.local', false),
  ('00000000-0000-4000-8000-0000000060a3', 'authenticated', 'authenticated', 'semzap60@test.local', false),
  ('00000000-0000-4000-8000-0000000060c1', 'authenticated', 'authenticated', 'convidado60@test.local', false);
insert into public.profiles (id, display_name) values ('00000000-0000-4000-8000-0000000060a1', 'Ana Souza'), ('00000000-0000-4000-8000-0000000060a2', 'Beto'),
  ('00000000-0000-4000-8000-0000000060a3', 'Caio'), ('00000000-0000-4000-8000-0000000060c1', 'Duda')
  on conflict (id) do update set display_name = excluded.display_name;
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000060a1', '5565911116060', now());
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000060a2', '5565922226060', now());
insert into public.user_contact_phone (user_id, phone, marketing_optin, marketing_optin_at, privacy_version) values
  ('00000000-0000-4000-8000-0000000060a1', '5565911116060', true, now(), '2026-12-09-v5'),
  ('00000000-0000-4000-8000-0000000060a2', '5565922226060', false, null, '2026-12-09-v5');

insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, start_at) values
  ('00000000-0000-4000-8000-0000000060e1', 'Festa da Ana', 'festa', '00000000-0000-4000-8000-0000000060a1', 'Ana', 6, 10, 10, now() - interval '2 days'),
  ('00000000-0000-4000-8000-0000000060e2', 'Festa do Beto', 'festa', '00000000-0000-4000-8000-0000000060a2', 'Beto', 6, 10, 10, now() - interval '2 days'),
  ('00000000-0000-4000-8000-0000000060e3', 'Festa do Caio', 'festa', '00000000-0000-4000-8000-0000000060a3', 'Caio', 6, 10, 10, now() - interval '2 days');
insert into public.participants (event_id, user_id, name) values ('00000000-0000-4000-8000-0000000060e1', '00000000-0000-4000-8000-0000000060c1', 'Duda');
update public.host_outbox set status = 'cancelado' where status = 'pendente';

-- ===================================================== revelou: agenda o aviso e a oferta de 30 dias (uma vez)
update public.events set revealed_at = now() where id in ('00000000-0000-4000-8000-0000000060e1', '00000000-0000-4000-8000-0000000060e2', '00000000-0000-4000-8000-0000000060e3');
select is((select count(*)::int from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000060e1' and kind = 'revelou'), 1, 'revelou: um aviso');
select ok((select send_after between now() + interval '29 days 23 hours' and now() + interval '30 days 1 hour'
           from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000060e1' and kind = 'oferta_proximo'), 'oferta do próximo evento em 30 dias');

-- ===================================================== o aviso sai mesmo depois da festa, com os números do álbum
select tests.so('00000000-0000-4000-8000-0000000060e1', 'revelou');
create temp table c1 as select * from public.host_claim_batch(10, 55);
select ok((select count(*) = 1 and bool_and(kind = 'revelou' and stat_guests = 1 and stat_photos = 0 and phone = '5565911116060') from c1),
          'revelou sai com fotos e convidados');
select tests.so('00000000-0000-4000-8000-0000000060e3', 'revelou');
select public.host_claim_batch(10, 55);
select is((select status || ':' || last_error from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000060e3' and kind = 'revelou'),
          'cancelado:sem_optin', 'sem WhatsApp: não sai');

-- ===================================================== 30 dias depois: oferta de 15% (na janela) e o desconto guardado na conta
select tests.so('00000000-0000-4000-8000-0000000060e1', 'oferta_proximo');
create temp table c2 as select * from public.host_claim_batch(10, 55);
select ok(case when public.offer_window_next(now()) is null
               then (select count(*) = 1 and bool_and(kind = 'oferta_proximo' and offer_percent = 15 and offer_expires_at > now() + interval '29 days'
                                                     and offer_amount_cents is null) from c2)
                    and exists (select 1 from public.host_next_offers where user_id = '00000000-0000-4000-8000-0000000060a1' and percent = 15 and used_at is null)
               else (select count(*) = 0 from c2)
                    and (select status = 'pendente' and next_attempt_at = public.offer_window_next(now())
                         from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000060e1' and kind = 'oferta_proximo')
          end, 'na janela sai com 15% e guarda o desconto; fora dela espera as 9h');

select tests.so('00000000-0000-4000-8000-0000000060e2', 'oferta_proximo');
select public.host_claim_batch(10, 55);
select is((select status || ':' || last_error from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000060e2' and kind = 'oferta_proximo'),
          'cancelado:sem_autorizacao', 'sem ofertas marcadas: não sai');

-- ===================================================== o desconto guardado entra no próximo evento (e o presente não soma)
insert into public.host_next_offers (user_id, source_event_id, percent, expires_at)
values ('00000000-0000-4000-8000-0000000060a1', '00000000-0000-4000-8000-0000000060e1', 15, now() + interval '30 days')
on conflict (source_event_id) do nothing;
insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, start_at) values
  ('00000000-0000-4000-8000-0000000060e4', 'Outra da Ana', 'festa', '00000000-0000-4000-8000-0000000060a1', 'Ana', 6, 10, 10, now() + interval '10 days');
select is((select kind || ':' || percent from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000060e4'), 'proximo:15', 'o novo evento já tem os 15%');
select ok((select used_event_id = '00000000-0000-4000-8000-0000000060e4' from public.host_next_offers where source_event_id = '00000000-0000-4000-8000-0000000060e1'),
          'o desconto foi usado');
select is((public.payments_quote_internal('00000000-0000-4000-8000-0000000060e4', 'ate150') ->> 'amountCents')::int, 2542, 'cotação: R$ 25,42 em vez de R$ 29,90');
select tests.login('00000000-0000-4000-8000-0000000060a1');
select is((public.claim_welcome_offer('00000000-0000-4000-8000-0000000060e4') ->> 'kind'), 'proximo', 'quem volta fica com os 15%, sem o presente');
reset role;
select is((select count(*)::int from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000060e4' and kind = 'oferta_presente'), 0, 'e sem o texto do presente');

-- ===================================================== já criou outro evento: a oferta do próximo não sai
update public.host_outbox set status = 'pendente', last_error = null, attempts = 0, sent_at = null,
       send_after = now() - interval '1 minute', next_attempt_at = now() - interval '1 minute'
 where event_id = '00000000-0000-4000-8000-0000000060e1' and kind = 'oferta_proximo';
select public.host_claim_batch(10, 55);
select is((select status || ':' || last_error from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000060e1' and kind = 'oferta_proximo'),
          'cancelado:ja_criou', 'já criou outro evento: não sai');

-- ===================================================== a oferta do próximo conta na regra dos 3 dias
update public.host_outbox set status = 'enviado', sent_at = now() - interval '1 day', last_error = null
 where event_id = '00000000-0000-4000-8000-0000000060e1' and kind = 'oferta_proximo';
select ok(not public.host_offer_eligible('00000000-0000-4000-8000-0000000060a1', '00000000-0000-4000-8000-0000000060e4', 0), 'oferta do próximo há 1 dia: nada de outra oferta');

select * from finish();
rollback;
