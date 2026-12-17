-- pgTAP · Login do anfitrião pelo WhatsApp: pedido com segredo, número precisa bater, uso único, conta certa e ritmo único de envio.
begin;
select no_plan();

-- 54a1: anfitrião Google que já confirmou avisos por WhatsApp (número provado) | 54a2: conta com telefone, sem avisos
insert into auth.users (id, aud, role, email, phone, is_anonymous) values
  ('00000000-0000-4000-8000-0000000054a1', 'authenticated', 'authenticated', 'host54@test.local', null, false),
  ('00000000-0000-4000-8000-0000000054a2', 'authenticated', 'authenticated', 'tel54@retorno.invalid', '5565988882222', false),
  ('00000000-0000-4000-8000-0000000054a3', 'authenticated', 'authenticated', null, '5565977773333', true);
select public.host_whatsapp_apply_event('optin.confirmed', '00000000-0000-4000-8000-0000000054a1', '5565999991111', now());

-- ---------------------------------------------------------------- privilégios
select ok(has_function_privilege('anon', 'public.login_whatsapp_available()', 'EXECUTE'), 'a tela sabe se o recurso está ligado');
select ok(not has_function_privilege('anon', 'public.login_wa_start(uuid,text,text,boolean,text)', 'EXECUTE'), 'anônimo não grava pedido direto');
select ok(not has_function_privilege('authenticated', 'public.login_wa_claim(uuid,text)', 'EXECUTE'), 'cliente não troca pedido direto');
select ok(not has_function_privilege('authenticated', 'public.login_wa_user_for_phone(text)', 'EXECUTE'), 'cliente não descobre conta por número');
select ok(not has_function_privilege('authenticated', 'public.wa_pace_reserve(int)', 'EXECUTE'), 'cliente não mexe no ritmo');

-- ---------------------------------------------------------------- desligado por padrão
select is(public.login_whatsapp_available(), false, 'sem flag: desligado');
select throws_ok($$select public.login_wa_start('00000000-0000-4000-8000-0000000054f1', repeat('a', 64), '65999991111', false, null)$$, 'MM004', null, 'desligado não aceita pedido');
insert into public.feature_flags (key, enabled) values ('login_whatsapp', true) on conflict (key) do update set enabled = true;
select is(public.login_whatsapp_available(), true, 'flag ligada');

-- ---------------------------------------------------------------- fluxo feliz: anfitrião existente
select lives_ok($$select public.login_wa_start('00000000-0000-4000-8000-0000000054f1', repeat('a', 64), '(65) 99999-1111', true, null)$$, 'pedido gravado');
select is((public.login_wa_claim('00000000-0000-4000-8000-0000000054f1', repeat('a', 64)))->>'status', 'pendente', 'antes da mensagem: pendente');
select is((public.login_wa_claim('00000000-0000-4000-8000-0000000054f1', repeat('b', 64)))->>'status', 'invalido', 'segredo errado: inválido');
-- o WhatsApp às vezes informa o celular sem o 9 extra
select is(public.login_wa_confirm('00000000-0000-4000-8000-0000000054f1', '556599991111'), 'applied', 'mensagem do mesmo número confirma');
select is(public.login_wa_confirm('00000000-0000-4000-8000-0000000054f1', '556599991111'), 'stale', 'webhook repetido não muda nada');
select is((public.login_wa_claim('00000000-0000-4000-8000-0000000054f1', repeat('a', 64)))->>'status', 'ok', 'confirmado troca por sessão');
select is((public.login_wa_claim('00000000-0000-4000-8000-0000000054f1', repeat('a', 64)))->>'status', 'invalido', 'uso único');
select is(public.login_wa_user_for_phone('5565999991111'), '00000000-0000-4000-8000-0000000054a1'::uuid, 'número provado leva à conta Google do anfitrião');
select lives_ok($$select public.login_wa_finish('00000000-0000-4000-8000-0000000054f1', '00000000-0000-4000-8000-0000000054a1')$$, 'pedido ligado à conta');
select is((select marketing_optin from public.user_contact_phone where user_id = '00000000-0000-4000-8000-0000000054a1'), true, 'caixa de ofertas marcada: autorização gravada');
select is(public.login_wa_revoke('00000000-0000-4000-8000-0000000054f1', now() + interval '1 minute'), 'applied', 'SAIR depois do login revoga os avisos da conta');
select is((select whatsapp_optin from public.host_whatsapp where user_id = '00000000-0000-4000-8000-0000000054a1'), false, 'avisos desligados');

-- ---------------------------------------------------------------- outro número não entra
select lives_ok($$select public.login_wa_start('00000000-0000-4000-8000-0000000054f2', repeat('c', 64), '65999991111', false, null)$$, 'segundo pedido');
select is(public.login_wa_confirm('00000000-0000-4000-8000-0000000054f2', '5511912345678'), 'blocked', 'mensagem de outro número é recusada');
select is((public.login_wa_claim('00000000-0000-4000-8000-0000000054f2', repeat('c', 64)))->>'status', 'outro_numero', 'a tela explica');

-- ---------------------------------------------------------------- expirado
select lives_ok($$select public.login_wa_start('00000000-0000-4000-8000-0000000054f3', repeat('d', 64), '65988882222', false, null)$$, 'terceiro pedido');
update public.login_wa_requests set expires_at = now() - interval '1 minute' where id = '00000000-0000-4000-8000-0000000054f3';
select is(public.login_wa_confirm('00000000-0000-4000-8000-0000000054f3', '5565988882222'), 'stale', 'mensagem depois do prazo não confirma');
select is((public.login_wa_claim('00000000-0000-4000-8000-0000000054f3', repeat('d', 64)))->>'status', 'expirado', 'a tela pede de novo');

-- ---------------------------------------------------------------- de quem é o número
select is(public.login_wa_user_for_phone('5565988882222'), '00000000-0000-4000-8000-0000000054a2'::uuid, 'telefone da conta');
select is(public.login_wa_user_for_phone('5565977773333'), null, 'convidado anônimo nunca vira conta de anfitrião');
select is(public.login_wa_user_for_phone('5521911112222'), null, 'número novo: conta nova');

-- ---------------------------------------------------------------- limite por número
select throws_ok($$select public.login_wa_start(gen_random_uuid(), repeat('e', 64), '65966665555', false, null) from generate_series(1, 6)$$, 'MM006', null, 'sexto pedido do mesmo número em 15 min é recusado');

-- ---------------------------------------------------------------- ritmo único (regra 1)
update public.wa_pacing set next_at = now() - interval '1 second';
select is(public.wa_pace_wait_ms(), 0, 'vaga livre');
select is(public.wa_pace_reserve(12000), 0, 'reserva na hora');
select ok((select next_at from public.wa_pacing) between now() + interval '60 seconds' and now() + interval '90 seconds', 'próxima vaga entre 60 e 90 s');
select is(public.wa_pace_reserve(12000), null, 'segunda pessoa na mesma rodada não passa');

select * from finish();
rollback;
