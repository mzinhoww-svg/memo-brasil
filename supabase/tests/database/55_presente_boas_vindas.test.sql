-- pgTAP · presente de boas-vindas (régua de ofertas, item 1): quem fica no grátis ganha 20% por 72 h, só na tela.
-- Uma oferta por evento: quando o limite chega com o presente valendo, a mesma oferta vira "limite" e o aviso sai como antes.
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

insert into auth.users (id, aud, role, email, is_anonymous) values
  ('00000000-0000-4000-8000-0000000055a1', 'authenticated', 'authenticated', 'host55@test.local', false),
  ('00000000-0000-4000-8000-0000000055a2', 'authenticated', 'authenticated', 'outro55@test.local', false);
insert into auth.users (id, aud, role, email, is_anonymous)
select ('00000000-0000-4000-8000-0000000055' || lpad(g::text, 2, '0'))::uuid, 'authenticated', 'authenticated', 'g' || g || '@t55.local', false
from generate_series(10, 19) g;
insert into public.profiles (id, display_name) select id, 'Pessoa' from auth.users where email like '%55@test.local' or email like '%@t55.local'
  on conflict (id) do nothing;
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000055a1', '5565911115555', now());

-- e1: festa daqui a 5 dias (presente vale 72 h); e2: festa daqui a 2 h (presente vence no fim da festa);
-- e3: criado há 2 dias; e4: de teste; e5: festa já acabou
insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, start_at) values
  ('00000000-0000-4000-8000-0000000055e1', 'Festa longe', 'festa', '00000000-0000-4000-8000-0000000055a1', 'Host', 6, 10, 10, now() + interval '5 days'),
  ('00000000-0000-4000-8000-0000000055e2', 'Festa hoje', 'festa', '00000000-0000-4000-8000-0000000055a1', 'Host', 2, 10, 10, now()),
  ('00000000-0000-4000-8000-0000000055e3', 'Festa antiga', 'festa', '00000000-0000-4000-8000-0000000055a1', 'Host', 6, 10, 10, now() + interval '5 days'),
  ('00000000-0000-4000-8000-0000000055e4', 'Festa teste', 'festa', '00000000-0000-4000-8000-0000000055a1', 'Host', 6, 10, 10, now() + interval '5 days'),
  ('00000000-0000-4000-8000-0000000055e5', 'Festa acabou', 'festa', '00000000-0000-4000-8000-0000000055a1', 'Host', 1, 10, 10, now() - interval '3 hours');
update public.events set created_at = now() - interval '2 days' where id = '00000000-0000-4000-8000-0000000055e3';
update public.events set is_test = true where id = '00000000-0000-4000-8000-0000000055e4';
update public.host_outbox set status = 'cancelado' where status = 'pendente';

-- ===================================================== privilégios
select ok(has_function_privilege('authenticated', 'public.claim_welcome_offer(uuid)', 'execute'), 'anfitrião chama o presente');
select ok(not has_function_privilege('anon', 'public.claim_welcome_offer(uuid)', 'execute'), 'anônimo não chama');
select tests.login('00000000-0000-4000-8000-0000000055a2');
select throws_ok($$select public.claim_welcome_offer('00000000-0000-4000-8000-0000000055e1')$$, 'MM004', null, 'outra pessoa não pega o presente');
reset role;

-- ===================================================== presente
select tests.login('00000000-0000-4000-8000-0000000055a1');
select is(public.claim_welcome_offer('00000000-0000-4000-8000-0000000055e1') - 'expiresAt',
          '{"percent":33,"kind":"boas_vindas","planCode":"ate150","listCents":2990,"amountCents":1990}'::jsonb,
          '20%: R$ 117,60 em vez de R$ 147');
select is((public.event_upgrade_offer('00000000-0000-4000-8000-0000000055e1') ->> 'kind'), 'boas_vindas', 'painel vê o presente');
select is(public.payments_quote('00000000-0000-4000-8000-0000000055e1', 'ate150') ->> 'amountCents', '1990', 'cotação aplica o preço do presente (R$ 19,90)');
select is(public.payments_quote('00000000-0000-4000-8000-0000000055e1', 'ate300') ->> 'amountCents', '3590', 'no de 300 o presente é R$ 35,90');
select is(public.claim_welcome_offer('00000000-0000-4000-8000-0000000055e2') ->> 'kind', 'boas_vindas', 'festa hoje também ganha');
select is(public.claim_welcome_offer('00000000-0000-4000-8000-0000000055e3'), null, 'criado há mais de 24 h: sem presente');
select is(public.claim_welcome_offer('00000000-0000-4000-8000-0000000055e4'), null, 'evento de teste: sem presente');
select is(public.claim_welcome_offer('00000000-0000-4000-8000-0000000055e5'), null, 'festa que já acabou: sem presente');
reset role;
select ok((select expires_at between now() + interval '71 hours 59 minutes' and now() + interval '72 hours'
           from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e1'), 'vale 72 h');
select ok((select expires_at <= now() + interval '2 hours' from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e2'),
          'não passa do fim da festa');
select is((select count(*)::int from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000055e1' and status = 'pendente' and kind = 'ativ_limite'),
          0, 'presente não manda WhatsApp');

-- chamar de novo não cria outro nem estica o prazo
select expires_at as exp1 from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e1' \gset
select tests.login('00000000-0000-4000-8000-0000000055a1');
select public.claim_welcome_offer('00000000-0000-4000-8000-0000000055e1');
reset role;
select is((select count(*)::int from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e1'), 1, 'um presente por evento');
select is((select expires_at from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e1'), :'exp1'::timestamptz, 'prazo não estica');

-- ===================================================== o limite chega com o presente valendo: mesma oferta, aviso sai
insert into public.participants (event_id, user_id, name)
select '00000000-0000-4000-8000-0000000055e1', ('00000000-0000-4000-8000-0000000055' || lpad(g::text, 2, '0'))::uuid, 'C' || g from generate_series(10, 17) g;
select ok((select limit_reached_at is not null and percent = 20 from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e1'),
          '8 de 10: a oferta vira de limite, 20%, sem somar');
select is((select expires_at from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e1'), :'exp1'::timestamptz,
          'prazo fica o mais longo (o do presente)');
select is((select status from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000055e1' and kind = 'ativ_limite'), 'pendente', 'aviso de limite na fila');
select tests.login('00000000-0000-4000-8000-0000000055a1');
select is((public.event_upgrade_offer('00000000-0000-4000-8000-0000000055e1') ->> 'kind'), 'limite', 'painel passa a tratar como limite');
reset role;
insert into public.participants (event_id, user_id, name) values ('00000000-0000-4000-8000-0000000055e1', '00000000-0000-4000-8000-000000005518', 'C18');
select is((select count(*)::int from public.host_outbox where event_id = '00000000-0000-4000-8000-0000000055e1' and kind = 'ativ_limite'), 1, 'aviso uma vez só');

-- presente vencido + limite depois: ganha 48 h a partir do limite
update public.upgrade_offers set expires_at = now() - interval '1 minute' where event_id = '00000000-0000-4000-8000-0000000055e2';
insert into public.participants (event_id, user_id, name)
select '00000000-0000-4000-8000-0000000055e2', ('00000000-0000-4000-8000-0000000055' || lpad(g::text, 2, '0'))::uuid, 'C' || g from generate_series(10, 17) g;
select ok((select limit_reached_at is not null and expires_at > now() + interval '47 hours' from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e2'),
          'presente vencido: o limite dá 48 h novas');
select is((select kind from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e2'), 'limite', 'presente vencido vira oferta de limite');
select tests.login('00000000-0000-4000-8000-0000000055a1');
select is(public.payments_quote('00000000-0000-4000-8000-0000000055e2', 'ate150') ->> 'amountCents', '2392', 'limite depois do presente: 20% (R$ 23,92)');
select is(public.payments_quote('00000000-0000-4000-8000-0000000055e1', 'ate150') ->> 'amountCents', '1990', 'limite com o presente valendo: segue o preço do presente');
reset role;

-- mudar a data da festa não estica o prazo do presente
create temporary table prazo_antes on commit drop as select expires_at from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e1';
update public.events set start_at = start_at + interval '40 days' where id = '00000000-0000-4000-8000-0000000055e1';
select is((select expires_at from public.upgrade_offers where event_id = '00000000-0000-4000-8000-0000000055e1'), (select expires_at from prazo_antes), 'data da festa mudada: o prazo do presente continua o mesmo');

select * from finish();
rollback;
