-- pgTAP · popup de oferta: o banco decide se mostra (upsell_open), guarda o que a pessoa escolheu (upsell_mark) e conta no Master.
-- Quando a resposta é null nada pode nascer: nem presente, nem WhatsApp de oferta.
begin;
select no_plan();

create schema tests;
create function tests.login(p_user uuid, p_role text default null) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated', 'is_anonymous', false, 'aal', 'aal1',
    'app_metadata', case when p_role is not null then json_build_object('role', p_role) else '{}'::json end)::text, true);
  set local role authenticated;
end $$;
create function tests.uid(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000062' || p)::uuid $$;
-- cria um evento grátis do anfitrião a1, daqui a 5 dias, criado agora
create function tests.evento(p text, p_host text default 'a1') returns uuid language sql as $$
  insert into public.events (id, title, category, host_id, host_name, duration_hours, capacity, shots_per_person, start_at)
  values (tests.uid(p), 'Festa ' || p, 'festa', tests.uid(p_host), 'Host', 6, 10, 10, now() + interval '5 days') returning id
$$;
create function tests.convidados(p text, p_n int) returns void language sql as $$
  insert into public.participants (event_id, user_id, name) select tests.uid(p), tests.uid(g::text), 'C' || g from generate_series(10, 9 + p_n) g
  on conflict do nothing
$$;
create function tests.pedido(p text, p_plan text, p_status text, p_env text default 'production', p_paid timestamptz default null) returns uuid language sql as $$
  insert into public.payment_orders (event_id, host_id, plan_code, amount_cents, provider, provider_env, idempotency_key, status, paid_at)
  select id, host_id, p_plan, 990, 'validapay', p_env, gen_random_uuid(), p_status::public.payment_status, p_paid from public.events where id = tests.uid(p)
  returning id
$$;
create function tests.abre(p text, p_kind text default 'antes_de_pagar') returns jsonb language sql as $$ select public.upsell_open(tests.uid(p), p_kind) $$;
-- nada nasceu para o evento
create function tests.nada(p text) returns boolean language sql security definer as $$
  select not exists (select 1 from public.upgrade_offers where event_id = tests.uid(p))
     and not exists (select 1 from public.host_outbox where event_id = tests.uid(p) and kind = 'oferta_presente')
     and not exists (select 1 from public.upsell_prompts where event_id = tests.uid(p))
$$;
grant usage on schema tests to authenticated, anon;
grant execute on all functions in schema tests to authenticated, anon;

update public.platform_settings set value = to_jsonb('production'::text) where key = 'payments_env';
insert into public.feature_flags (key, enabled) values ('popup_oferta', true), ('validapay_checkout', true)
  on conflict (key) do update set enabled = excluded.enabled;

insert into auth.users (id, aud, role, email, is_anonymous)
select tests.uid(x), 'authenticated', 'authenticated', x || '@t62.local', false
from unnest(array['a1', 'a2', 'a3', 'a4'] || array(select g::text from generate_series(10, 19) g)) x;
insert into public.profiles (id, display_name) select id, 'Pessoa' from auth.users where email like '%@t62.local' on conflict (id) do nothing;
insert into public.platform_roles (user_id, role) values (tests.uid('a3'), 'master');

select tests.evento('e1');

-- ===================================================== privilégios
select ok((select relrowsecurity from pg_class where oid = 'public.upsell_prompts'::regclass), 'RLS ligada');
select is((select count(*)::int from pg_policies where tablename = 'upsell_prompts'), 0, 'sem policy');
select is((select count(*)::int from unnest(array['anon', 'authenticated', 'service_role']) r, unnest(array['select', 'insert', 'update', 'delete']) a
           where has_table_privilege(r, 'public.upsell_prompts', a)), 0, 'ninguém lê nem grava a tabela direto');
select ok(has_function_privilege('authenticated', 'public.upsell_open(uuid, text)', 'execute')
      and has_function_privilege('authenticated', 'public.upsell_mark(uuid, text, text)', 'execute'), 'anfitrião chama as funções');
select ok(not has_function_privilege('anon', 'public.upsell_open(uuid, text)', 'execute')
      and not has_function_privilege('anon', 'public.upsell_mark(uuid, text, text)', 'execute'), 'sem anon');
select is((select count(*)::int from pg_proc where oid in ('public.upsell_open(uuid, text)'::regprocedure, 'public.upsell_mark(uuid, text, text)'::regprocedure)
           and prosecdef and provolatile = 'v' and proconfig = array['search_path=""']), 2, 'definer, volatile e search_path vazio');

select tests.login(tests.uid('a2'));
select throws_ok($$select tests.abre('e1')$$, 'MM004', null, 'outra pessoa não abre');
select throws_ok($$select tests.abre('e1', 'limite')$$, 'MM004', null, 'nem o do painel');
select throws_ok($$select public.upsell_mark(tests.uid('e1'), 'antes_de_pagar', 'visto')$$, 'MM004', null, 'outra pessoa não marca');
reset role;
select tests.login(tests.uid('a3'), 'master');
select throws_ok($$select tests.abre('e1')$$, 'MM004', null, 'nem o Master: não é o anfitrião');
reset role;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select tests.abre('e1')$$, 'MM004', null, 'sem sessão');
select throws_ok($$select public.upsell_mark(tests.uid('e1'), 'antes_de_pagar', 'visto')$$, 'MM004', null, 'sem sessão não marca');
reset role;
select tests.login(tests.uid('a1'));
select throws_ok($$select tests.abre('e1', 'outro')$$, 'MM005', null, 'tipo desconhecido');
select throws_ok($$select tests.abre('e1', null)$$, 'MM005', null, 'tipo nulo');
select throws_ok($$select public.upsell_mark(tests.uid('e1'), 'outro', 'visto')$$, 'MM005', null, 'marcar: tipo desconhecido');
select throws_ok($$select public.upsell_mark(tests.uid('e1'), 'antes_de_pagar', 'talvez')$$, 'MM005', null, 'marcar: passo desconhecido');
select throws_ok($$select public.upsell_mark(tests.uid('e1'), 'antes_de_pagar', null)$$, 'MM005', null, 'marcar: passo nulo');
reset role;
select ok(tests.nada('e1'), 'as recusas não criaram nada');

-- ===================================================== a chave, e o evento de teste
select tests.evento('b1');
update public.events set is_test = true where id = tests.uid('b1');
delete from public.feature_flags where key = 'popup_oferta';
select tests.login(tests.uid('a1'));
select is(tests.abre('e1'), null, 'sem linha da chave: desligado');
select is(tests.abre('b1'), '{"kind":"antes_de_pagar","from":{"code":"ate50","amountCents":990,"maxGuests":50,"maxShots":36},"to":{"code":"ate150","amountCents":2990,"maxGuests":150,"maxShots":36},"laterCents":2000}'::jsonb,
          'evento de teste aparece com a chave desligada, sem desconto e sem as partes do presente');
reset role;
select ok(tests.nada('e1') and tests.nada('b1'), 'nem presente nem WhatsApp');
insert into public.feature_flags (key, enabled) values ('popup_oferta', false);
select tests.login(tests.uid('a1'));
select is(tests.abre('e1'), null, 'chave desligada');
reset role;
update public.feature_flags set enabled = true where key = 'popup_oferta';

-- ===================================================== quando não pode comprar, não oferece (e nada nasce)
update public.feature_flags set enabled = false where key = 'validapay_checkout';
select tests.login(tests.uid('a1'));
select is(tests.abre('e1'), null, 'checkout desligado');
reset role;
update public.feature_flags set enabled = true where key = 'validapay_checkout';

update public.platform_settings set value = to_jsonb('desligado'::text) where key = 'payments_env';
select tests.login(tests.uid('a1'));
select is(tests.abre('e1'), null, 'pagamento desligado');
reset role;
update public.platform_settings set value = to_jsonb('production'::text) where key = 'payments_env';

update public.plans set production_active = false where code = 'ate50';
select tests.login(tests.uid('a1'));
select is(tests.abre('e1'), null, 'plano de 50 inativo');
reset role;
update public.plans set production_active = code <> 'ate150' where code in ('ate50', 'ate150');
select tests.login(tests.uid('a1'));
select is(tests.abre('e1'), null, 'plano de 150 inativo');
reset role;
update public.plans set production_active = true where code = 'ate150';

update public.plans set price_cents = 990 where code = 'ate150';
select tests.login(tests.uid('a1'));
select is(tests.abre('e1'), null, 'o de 150 custa igual');
reset role;
update public.plans set price_cents = 2990, welcome_price_cents = 900 where code = 'ate150';
select tests.login(tests.uid('a1'));
select is(tests.abre('e1'), null, 'com o presente o de 150 ficaria mais barato');
reset role;
select ok(tests.nada('e1'), 'o presente é desfeito, com o WhatsApp dele');
update public.plans set welcome_price_cents = 50 where code = 'ate150';
select tests.login(tests.uid('a1'));
select is(tests.abre('e1'), null, 'com o presente o de 150 ficaria abaixo do mínimo cobrável');
reset role;
select ok(tests.nada('e1'), 'e nada nasce');
update public.plans set welcome_price_cents = 1990 where code = 'ate150';

select tests.evento('b2');
update public.events set start_at = now() - interval '7 hours' where id = tests.uid('b2');
select tests.evento('b3');
update public.events set deleted_at = now() where id = tests.uid('b3');
select tests.login(tests.uid('a1'));
select is(tests.abre('b2'), null, 'festa encerrada');
select throws_ok($$select tests.abre('b3')$$, 'MM004', null, 'evento apagado');
select throws_ok($$select public.upsell_mark(tests.uid('b3'), 'antes_de_pagar', 'visto')$$, 'MM004', null, 'evento apagado não marca');
reset role;
select ok(tests.nada('b2') and tests.nada('b3'), 'encerrada ou apagada: nada nasce');

-- ===================================================== já teve pedido, em qualquer estado
select tests.evento('b4');
select tests.pedido('b4', 'ate50', 'pendente') as pb4 \gset
select tests.login(tests.uid('a1'));
select is(tests.abre('b4'), null, 'Pix aberto');
reset role;
update public.payment_orders set status = 'expirado' where id = :'pb4';
select tests.login(tests.uid('a1'));
select is(tests.abre('b4'), null, 'pedido expirado também conta');
reset role;
update public.payment_orders set status = 'cancelado', provider_env = 'sandbox' where id = :'pb4';
select tests.login(tests.uid('a1'));
select is(tests.abre('b4'), null, 'cancelado e de sandbox também');
reset role;
select ok(tests.nada('b4'), 'quem já tem pedido não ganha presente');

-- ===================================================== o que a pessoa disse no quiz
select tests.evento('b5');
insert into public.funnel_leads (quiz, guests, event_id, user_id) values ('quiz62', 50, tests.uid('b5'), tests.uid('a1'));
select tests.login(tests.uid('a1'));
select is(tests.abre('b5'), null, 'quiz: até 50');
reset role;
select ok(tests.nada('b5'), 'e não ganha presente');
update public.funnel_leads set guests = null where event_id = tests.uid('b5');
select tests.login(tests.uid('a1'));
select isnt(tests.abre('b5'), null, 'quiz sem número: aparece');
reset role;
select tests.evento('b6');
insert into public.funnel_leads (quiz, guests, event_id, user_id) values ('quiz62', 51, tests.uid('b6'), tests.uid('a1'));
select tests.login(tests.uid('a1'));
select isnt(tests.abre('b6'), null, 'quiz: mais de 50 aparece');

-- ===================================================== aparece, com o presente
select is(tests.abre('e1') - 'expiresAt', '{"kind":"antes_de_pagar","from":{"code":"ate50","amountCents":990,"maxGuests":50,"maxShots":36},"to":{"code":"ate150","amountCents":1990,"listCents":2990,"maxGuests":150,"maxShots":36},"laterCents":2000,"gift":true}'::jsonb,
          'resposta com o presente: R$ 19,90 em vez de R$ 29,90');
reset role;
select id as oferta, expires_at as prazo from public.upgrade_offers where event_id = tests.uid('e1') \gset
select is(:'prazo'::timestamptz, now() + interval '72 hours', 'presente de 72 h');
select is((select count(*)::int from public.upsell_prompts where event_id = tests.uid('e1')), 0, 'abrir não marca como visto');
select tests.login(tests.uid('a1'));
select is((tests.abre('e1') ->> 'expiresAt')::timestamptz, :'prazo'::timestamptz, 'segunda chamada: mesma resposta e mesmo prazo');
select is(tests.abre('e1') #> '{to,amountCents}', public.payments_quote(tests.uid('e1'), 'ate150') -> 'amountCents', 'o preço do popup é o da cotação do pagamento');
select is(tests.abre('e1') #> '{from,amountCents}', public.payments_quote(tests.uid('e1'), 'ate50') -> 'amountCents', 'o de 50 também');
reset role;
select is((select count(*)::int from public.upgrade_offers where event_id = tests.uid('e1') and id = :'oferta'), 1, 'um presente só');
select is((select count(*)::int from public.host_outbox where event_id = tests.uid('e1') and kind = 'oferta_presente'), 1, 'um WhatsApp só');

-- sem direito ao presente (criado há mais de 24 h): preço cheio
select tests.evento('b7');
update public.events set created_at = now() - interval '25 hours' where id = tests.uid('b7');
select tests.login(tests.uid('a1'));
select is(tests.abre('b7'), '{"kind":"antes_de_pagar","from":{"code":"ate50","amountCents":990,"maxGuests":50,"maxShots":36},"to":{"code":"ate150","amountCents":2990,"maxGuests":150,"maxShots":36},"laterCents":2000}'::jsonb,
          'fora das 24 h: preço cheio');
reset role;
select ok(tests.nada('b7'), 'e sem presente');

-- outros descontos: 15% do próximo evento e 20% do limite não são presente
select tests.evento('b8');
insert into public.upgrade_offers (event_id, kind, percent, expires_at) values (tests.uid('b8'), 'proximo', 15, now() + interval '4 days');
select tests.login(tests.uid('a1'));
select is(tests.abre('b8') #>> '{to,amountCents}', '2542', '15% do próximo evento');
select is(tests.abre('b8') -> 'gift', 'false'::jsonb, 'não é presente');
select is((tests.abre('b8') ->> 'expiresAt')::timestamptz, now() + interval '4 days', 'com o prazo dele');
reset role;
update public.upgrade_offers set limit_reached_at = now() where event_id = tests.uid('b5');
select tests.login(tests.uid('a1'));
select is(tests.abre('b5') -> 'gift', 'false'::jsonb, 'o presente deixa de ser presente depois do limite');
select is(tests.abre('b5') #>> '{to,amountCents}', '1990', 'mas o preço dele continua');

-- ===================================================== visto e escolha
select is(public.upsell_mark(tests.uid('e1'), 'antes_de_pagar', 'visto')::text, '', 'marca visto');
select is(tests.abre('e1'), null, 'já apareceu: não volta, em nenhum aparelho');
reset role;
update public.upsell_prompts set shown_at = now() - interval '1 hour' where event_id = tests.uid('e1');
select tests.login(tests.uid('a1'));
select public.upsell_mark(tests.uid('e1'), 'antes_de_pagar', 'visto');
select public.upsell_mark(tests.uid('e1'), 'antes_de_pagar', 'ficou');
select public.upsell_mark(tests.uid('e1'), 'antes_de_pagar', 'aceitou');
reset role;
select is((select array_agg(row(kind, shown_at, choice, chosen_at)::text) from public.upsell_prompts where event_id = tests.uid('e1')),
          array[row('antes_de_pagar'::text, now() - interval '1 hour', 'ficou'::text, now())::text], 'uma linha, a primeira hora e a primeira escolha');
-- a escolha chega antes do "visto": não se perde
select tests.login(tests.uid('a1'));
select public.upsell_mark(tests.uid('b6'), 'antes_de_pagar', 'aceitou');
select public.upsell_mark(tests.uid('b6'), 'antes_de_pagar', 'visto');
select is(tests.abre('b6'), null, 'só a escolha também impede de voltar');
reset role;
select is((select choice from public.upsell_prompts where event_id = tests.uid('b6')), 'aceitou', 'escolha antes do visto fica');

-- ===================================================== depois de pagar o de 50: o que o popup prometeu, e nada de WhatsApp de oferta
insert into public.user_contact_phone (user_id, phone, marketing_optin, marketing_optin_at, privacy_version)
values (tests.uid('a1'), '5565911116262', true, now(), '2026-12-09-v5');
select public.host_whatsapp_apply_event('optin.confirmed', tests.uid('a1'), '5565911116262', now());
select id as aviso from public.host_outbox where event_id = tests.uid('e1') and kind = 'oferta_presente' \gset
select isnt(public.host_outbox_skip_reason(:'aviso'), 'sem_oferta', 'antes de pagar o presente vale');
select tests.pedido('e1', 'ate50', 'pago', 'production', now()) as pago \gset
insert into public.event_entitlements (event_id, plan_code, max_guests, max_shots, source, order_id, env) values (tests.uid('e1'), 'ate50', 50, 36, 'pago', :'pago', 'production');
select is(public.host_outbox_skip_reason(:'aviso'), 'sem_oferta', 'pagou o de 50: a oferta não sai');
select tests.login(tests.uid('a1'));
select is((public.payments_quote(tests.uid('e1'), 'ate150') ->> 'amountCents')::int, 2000, 'aumentar depois custa o laterCents (R$ 20)');
reset role;

-- ===================================================== painel: o grátis encheu
select tests.evento('c1');
insert into public.participants (event_id, user_id, name) values (tests.uid('c1'), tests.uid('a1'), 'Host');
select tests.convidados('c1', 9);
select tests.login(tests.uid('a1'));
select is(tests.abre('c1', 'limite'), null, '9 de 10 (o anfitrião não conta)');
reset role;
select tests.convidados('c1', 10);
select tests.login(tests.uid('a1'));
select is(tests.abre('c1', 'limite') - 'expiresAt', '{"kind":"limite","from":{"code":"ate50","amountCents":990,"maxGuests":50,"maxShots":36},"to":{"code":"ate150","amountCents":2392,"listCents":2990,"maxGuests":150,"maxShots":36},"laterCents":2000,"gift":false,"current":{"maxGuests":10,"maxShots":10}}'::jsonb,
          '10 de 10: 20% de desconto e os limites do grátis');
select is(tests.abre('c1', 'limite') ->> 'expiresAt', public.payments_quote(tests.uid('c1'), 'ate150') ->> 'offerExpiresAt', 'com o prazo real');
reset role;
select is((select count(*)::int from public.host_outbox where event_id = tests.uid('c1') and kind = 'oferta_presente'), 0, 'o popup do painel não cria presente');

select tests.pedido('c1', 'ate50', 'pendente') as pc1 \gset
select tests.login(tests.uid('a1'));
select is(tests.abre('c1', 'limite'), null, 'pagamento em aberto');
reset role;
update public.payment_orders set status = 'criado' where id = :'pc1';
select tests.login(tests.uid('a1'));
select is(tests.abre('c1', 'limite'), null, 'pedido recém-criado também');
reset role;
update public.payment_orders set status = 'expirado' where id = :'pc1';
select tests.login(tests.uid('a1'));
select isnt(tests.abre('c1', 'limite'), null, 'pedido que expirou não bloqueia');
reset role;

update public.feature_flags set enabled = false where key = 'popup_oferta';
select tests.login(tests.uid('a1'));
select is(tests.abre('c1', 'limite'), null, 'a mesma chave desliga os dois');
reset role;
update public.feature_flags set enabled = true where key = 'popup_oferta';

update public.upgrade_offers set expires_at = now() where event_id = tests.uid('c1');
select tests.login(tests.uid('a1'));
select is(tests.abre('c1', 'limite'), '{"kind":"limite","from":{"code":"ate50","amountCents":990,"maxGuests":50,"maxShots":36},"to":{"code":"ate150","amountCents":2990,"maxGuests":150,"maxShots":36},"laterCents":2000,"current":{"maxGuests":10,"maxShots":10}}'::jsonb,
          'desconto vencido: preço cheio');
reset role;

-- o presente ainda valendo quando enche: o preço dele, sem chamar de presente
select tests.evento('c2');
select tests.login(tests.uid('a1'));
select public.claim_welcome_offer(tests.uid('c2'));
reset role;
select tests.convidados('c2', 10);
select tests.login(tests.uid('a1'));
select is(tests.abre('c2', 'limite') #>> '{to,amountCents}', '1990', 'presente valendo: R$ 19,90');
select is(tests.abre('c2', 'limite') -> 'gift', 'false'::jsonb, 'depois do limite não é mais presente');
-- viu no painel: uma vez só, e não vê outro antes de pagar
select public.upsell_mark(tests.uid('c2'), 'limite', 'visto');
select is(tests.abre('c2', 'limite'), null, 'uma vez por evento');
select is(tests.abre('c2'), null, 'quem viu o do painel não vê o de antes de pagar');
reset role;

-- ver antes de pagar não impede o do painel; cortesia, pago e encerrado, sim
select tests.evento('c3');
select tests.login(tests.uid('a1'));
select public.upsell_mark(tests.uid('c3'), 'antes_de_pagar', 'ficou');
reset role;
select tests.convidados('c3', 10);
select tests.login(tests.uid('a1'));
select isnt(tests.abre('c3', 'limite'), null, 'quem ficou com 50 e não pagou ainda vê o do painel');
reset role;
insert into public.event_entitlements (event_id, plan_code, max_guests, max_shots, source, env) values (tests.uid('c3'), 'gratis', 10, 10, 'cortesia', 'nenhum');
select tests.login(tests.uid('a1'));
select is(tests.abre('c3', 'limite'), null, 'direito que não é o grátis');
reset role;
select tests.evento('c4');
select tests.convidados('c4', 10);
update public.events set start_at = now() - interval '7 hours' where id = tests.uid('c4');
select tests.login(tests.uid('a1'));
select is(tests.abre('c4', 'limite'), null, 'festa encerrada');
reset role;

-- ===================================================== Master
select tests.login(tests.uid('a2'));
select throws_ok($$select public.admin_config_overview()$$, 'MM004', null, 'só o Master lê os números');
reset role;
delete from public.upsell_prompts;
select tests.login(tests.uid('a3'), 'master');
select is(public.admin_config_overview() -> 'popup', '{"shown":0,"accepted":0,"paidUp":0,"paidAny":0}'::jsonb, 'sem aparições: zeros');
select is((select array_agg(k order by k) from jsonb_object_keys(public.admin_config_overview()) k), array['flags', 'paymentsEnv', 'popup', 'settings', 'webhook'], 'mantém tudo o que tinha');
select is((select array_agg(k order by k) from jsonb_object_keys(public.admin_config_overview() -> 'flags') k), array['popup_oferta', 'printed_album', 'validapay_card', 'validapay_checkout'], 'chaves');
select is((select array_agg(k order by k) from jsonb_object_keys(public.admin_config_overview() -> 'settings') k),
          array['capacityGracePct', 'companyCnpj', 'companyLegalName', 'pixMinutes', 'supportEmail', 'supportPhone'], 'parâmetros');
select is((select array_agg(k order by k) from jsonb_object_keys(public.admin_config_overview() -> 'webhook') k), array['failing', 'lastAt', 'pending'], 'webhook');
select is(public.admin_config_overview() #> '{flags,popup_oferta}', 'true'::jsonb, 'visão: popup ligado');
select lives_ok($$select public.admin_set_feature_flag('popup_oferta', false, '{}'::jsonb, 'Popup atrapalhando o pagamento')$$, 'desliga pelo Master, com motivo');
select is(public.admin_config_overview() #> '{flags,popup_oferta}', 'false'::jsonb, 'visão: popup desligado');
reset role;

-- contam: d1 (150 pago, viu os dois popups), d2 (50 pago), d3 (não pagou), d4 (pagou antes de ver), d5 (sandbox), d6 (estornado)
select tests.evento('d' || g, 'a2') from generate_series(1, 9) g;
update public.events set is_test = true where id = tests.uid('d7');
update public.events set host_id = tests.uid('a3') where id = tests.uid('d9'); -- equipe
insert into public.upsell_prompts (event_id, kind, shown_at, choice)
select tests.uid('d' || g), 'antes_de_pagar', now() - interval '2 days', case when g in (1, 7, 8, 9) then 'aceitou' when g = 2 then 'ficou' end from generate_series(1, 9) g;
insert into public.upsell_prompts (event_id, kind, shown_at, choice) values (tests.uid('d1'), 'limite', now() - interval '1 day', 'aceitou');
update public.upsell_prompts set shown_at = now() - interval '31 days' where event_id = tests.uid('d8');
select tests.pedido('d1', 'ate150', 'pago', 'production', now()), tests.pedido('d2', 'ate50', 'pago', 'production', now()),
       tests.pedido('d3', 'ate150', 'expirado'), tests.pedido('d4', 'ate150', 'pago', 'production', now() - interval '3 days'),
       tests.pedido('d5', 'ate150', 'pago', 'sandbox', now()), tests.pedido('d6', 'ate150', 'estornado', 'production', now()),
       tests.pedido('d7', 'ate150', 'pago', 'production', now()), tests.pedido('d8', 'ate150', 'pago', 'production', now()),
       tests.pedido('d9', 'ate150', 'pago', 'production', now());
select tests.login(tests.uid('a3'), 'master');
select is(public.admin_config_overview() -> 'popup', '{"shown":7,"accepted":2,"paidUp":1,"paidAny":2}'::jsonb,
          'fora: teste, equipe, mais de 30 dias, sandbox, estornado e pago antes de ver; quem viu os dois paga uma vez');
reset role;

select * from finish();
rollback;
