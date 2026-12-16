-- pgTAP · Avisos do evento por WhatsApp: só o anfitrião manda, só para quem deu o ok, sem ver números; agendar e cancelar.
begin;
select no_plan();

create schema tests;
create function tests.login(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
end $$;
grant usage on schema tests to authenticated;

-- 53a1 anfitrião | 53b1 com ok | 53b2 sem ok | 53b3 bloqueado com ok | 53b4 com ok que saiu (revogou)
insert into auth.users (id, aud, role, email, is_anonymous) values
  ('00000000-0000-4000-8000-0000000053a1', 'authenticated', 'authenticated', 'av-host@test.local', false),
  ('00000000-0000-4000-8000-0000000053b1', 'authenticated', 'authenticated', null, true),
  ('00000000-0000-4000-8000-0000000053b2', 'authenticated', 'authenticated', null, true),
  ('00000000-0000-4000-8000-0000000053b3', 'authenticated', 'authenticated', null, true),
  ('00000000-0000-4000-8000-0000000053b4', 'authenticated', 'authenticated', null, true);
insert into public.profiles (id) select id from auth.users where id::text like '00000000-0000-4000-8000-0000000053%' on conflict do nothing;
insert into public.events (id, title, category, host_id, host_name, start_at, duration_hours) values
  ('00000000-0000-4000-8000-0000000053e1', 'Festa Aviso', 'casamento', '00000000-0000-4000-8000-0000000053a1', 'H', now() - interval '1 hour', 6);
insert into public.participants (event_id, user_id, name, blocked_at) values
  ('00000000-0000-4000-8000-0000000053e1', '00000000-0000-4000-8000-0000000053b1', 'Ana', null),
  ('00000000-0000-4000-8000-0000000053e1', '00000000-0000-4000-8000-0000000053b2', 'Beto', null),
  ('00000000-0000-4000-8000-0000000053e1', '00000000-0000-4000-8000-0000000053b3', 'Caio', now()),
  ('00000000-0000-4000-8000-0000000053e1', '00000000-0000-4000-8000-0000000053b4', 'Duda', null);
select public.whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000053e1', '00000000-0000-4000-8000-0000000053b1', '5565999991111', now());
select public.whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000053e1', '00000000-0000-4000-8000-0000000053b4', '5565999994444', now());
-- o bloqueado tinha dado o ok antes do bloqueio
insert into public.participant_whatsapp (event_id, user_id, whatsapp_phone, whatsapp_optin) values
  ('00000000-0000-4000-8000-0000000053e1', '00000000-0000-4000-8000-0000000053b3', '5565999993333', true);

select ok(has_function_privilege('authenticated', 'public.whatsapp_send_notice(uuid,text,timestamptz)', 'EXECUTE'), 'o painel chama o envio');
select ok(not has_function_privilege('anon', 'public.whatsapp_send_notice(uuid,text,timestamptz)', 'EXECUTE'), 'anônimo não envia');

-- convidado não manda nem vê
select tests.login('00000000-0000-4000-8000-0000000053b1');
select throws_ok($$select public.whatsapp_send_notice('00000000-0000-4000-8000-0000000053e1', 'oi', null)$$, 'MM004', null, 'convidado não envia aviso');
select throws_ok($$select public.whatsapp_notice_audience('00000000-0000-4000-8000-0000000053e1')$$, 'MM004', null, 'convidado não vê a contagem');
select throws_ok($$select public.whatsapp_cancel_notices('00000000-0000-4000-8000-0000000053e1')$$, 'MM004', null, 'convidado não cancela');
reset role;

-- anfitrião: contagem sem números; flag desligada recusa
select tests.login('00000000-0000-4000-8000-0000000053a1');
select is((public.whatsapp_notice_audience('00000000-0000-4000-8000-0000000053e1')->>'optedIn')::int, 2, 'conta só quem deu o ok e não foi bloqueado');
select ok(public.whatsapp_notice_audience('00000000-0000-4000-8000-0000000053e1')::text !~ '5565', 'o anfitrião não vê nenhum número');
select is((public.whatsapp_notice_audience('00000000-0000-4000-8000-0000000053e1')->>'enabled')::boolean, false, 'mostra a flag desligada');
select throws_ok($$select public.whatsapp_send_notice('00000000-0000-4000-8000-0000000053e1', 'oi', null)$$, 'MM004', null, 'com a flag desligada não envia');
reset role;
insert into public.feature_flags (key, enabled) values ('whatsapp_avisos', true) on conflict (key) do update set enabled = true;

select tests.login('00000000-0000-4000-8000-0000000053a1');
select throws_ok($$select public.whatsapp_send_notice('00000000-0000-4000-8000-0000000053e1', '   ', null)$$, 'MM005', null, 'texto vazio é recusado');
select throws_ok($$select public.whatsapp_send_notice('00000000-0000-4000-8000-0000000053e1', repeat('a', 301), null)$$, 'MM005', null, 'texto longo é recusado');
select is(public.whatsapp_send_notice('00000000-0000-4000-8000-0000000053e1', '  Bolo   às 22h! ', now() + interval '2 hours'), 2, 'agendado para os 2 com ok');
reset role;
select is((select count(*)::int from public.whatsapp_outbox where kind like 'aviso\_%' and status = 'pendente'), 2, 'dois na fila');
select is((select distinct body from public.whatsapp_outbox where kind like 'aviso\_%'), 'Bolo às 22h!', 'texto limpo de espaços');
select ok(not exists (select 1 from public.whatsapp_outbox where user_id in ('00000000-0000-4000-8000-0000000053b2', '00000000-0000-4000-8000-0000000053b3')), 'sem ok e bloqueado ficam fora');
select is((select count(*)::int from public.whatsapp_claim_batch(10, 55)), 0, 'agendado não sai antes da hora');

-- um aviso novo substitui o anterior que ainda não saiu
select tests.login('00000000-0000-4000-8000-0000000053a1');
select pg_sleep(0.01);
select is(public.whatsapp_send_notice('00000000-0000-4000-8000-0000000053e1', 'Agora sim', null), 2, 'novo aviso para já');
reset role;
select is((select count(*)::int from public.whatsapp_outbox where kind like 'aviso\_%' and status = 'revogado' and last_error = 'cancelado'), 2, 'o agendado anterior foi cancelado');

-- quem saiu antes do envio não recebe
update public.participant_whatsapp set whatsapp_optin = false, revoked_at = now() where user_id = '00000000-0000-4000-8000-0000000053b4';
select results_eq($$select user_id, body from public.whatsapp_claim_batch(10, 55)$$,
  $$values ('00000000-0000-4000-8000-0000000053b1'::uuid, 'Agora sim'::text)$$, 'o worker recebe o texto, só para quem segue com ok');

select tests.login('00000000-0000-4000-8000-0000000053a1');
select is((public.whatsapp_notice_audience('00000000-0000-4000-8000-0000000053e1')->'last'->>'total')::int, 2, 'resumo do último aviso');
select is(public.whatsapp_cancel_notices('00000000-0000-4000-8000-0000000053e1'), 0, 'nada pendente para cancelar (um em envio, um revogado)');
reset role;

select * from finish();
rollback;
