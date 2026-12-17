-- Login do ANFITRIÃO pelo WhatsApp (telefone primeiro, Google como segunda opção) + ritmo único de envio. ADITIVA.
--
-- Por que a pessoa manda o código (e não o contrário): o wa-gateway só envia para quem já falou com o chip (409 NO_OPT_IN) e um
-- disparo frio de código para número desconhecido é o padrão que a Meta pune. Então o login é "código de volta":
--   1. a tela pede o número e abre o WhatsApp com a mensagem pronta "Quero entrar no Revela. Código: REV-XXXX";
--   2. a pessoa envia; o gateway confirma por webhook (subject `login.<pedido>`) com o número de quem mandou;
--   3. a tela, que espera em silêncio, troca o pedido por uma sessão. O login NÃO depende de nenhuma mensagem nossa sair,
--      então a fila lenta (regra 1: uma pessoa a cada 60 a 90 s) nunca segura ninguém na porta.
-- Segurança: o segredo do pedido (32 bytes) fica só no navegador que começou; aqui vai o SHA-256. Uso único, 15 min. O número
-- que mandou precisa ser o digitado. Nada de telefone em log nem em auditoria.
-- Liga e desliga pela flag `login_whatsapp` (sem linha = desligado: as telas mostram só o Google, como hoje).

-- ---------------------------------------------------------------- pedidos de login
create table public.login_wa_requests (
  id uuid primary key,
  secret_hash text not null check (secret_hash ~ '^[0-9a-f]{64}$'),
  phone_typed text not null check (phone_typed ~ '^55[1-9][0-9][0-9]{8,9}$'),
  marketing boolean not null default false,
  status text not null default 'pendente' check (status in ('pendente', 'confirmado', 'outro_numero', 'usado')),
  phone text check (phone is null or phone ~ '^[0-9]{10,15}$'),
  user_id uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  confirmed_at timestamptz,
  used_at timestamptz
);
create index login_wa_requests_expiry_idx on public.login_wa_requests (expires_at);
alter table public.login_wa_requests enable row level security;
revoke all on public.login_wa_requests from anon, authenticated;
grant select, insert, update, delete on public.login_wa_requests to service_role;

-- celular brasileiro com ou sem o 9 extra (o WhatsApp às vezes informa sem o 9): compara pelos 8 últimos dígitos + DDD
create function public.login_wa_same_phone(a text, b text) returns boolean
language sql immutable set search_path = '' as $$
  select a is not null and b is not null and (a = b or (left(a, 4) = left(b, 4) and right(a, 8) = right(b, 8)))
$$;

-- a tela só mostra o telefone com o recurso ligado (sai só o booleano)
create function public.login_whatsapp_available() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.feature_flags where key = 'login_whatsapp' and enabled)
$$;
revoke all on function public.login_whatsapp_available() from public;
grant execute on function public.login_whatsapp_available() to anon, authenticated;

-- início (Edge Function whatsapp-login): limite por rede e por número, limpeza oportunista
create function public.login_wa_start(p_id uuid, p_secret_hash text, p_phone text, p_marketing boolean, p_ip_hash text) returns void
language plpgsql security definer set search_path = '' as $$
declare n text := public.normalize_br_phone(p_phone);
begin
  if not public.login_whatsapp_available() then raise exception 'indisponivel' using errcode = 'MM004'; end if;
  if p_id is null or p_secret_hash is null or p_secret_hash !~ '^[0-9a-f]{64}$' or n is null then
    raise exception 'invalid' using errcode = 'MM005';
  end if;
  if p_ip_hash is not null and p_ip_hash ~ '^[0-9a-f]{64}$' then
    perform public.check_rate_limit('loginwa:ip:' || left(p_ip_hash, 32), 10, interval '15 minutes');
  end if;
  perform public.check_rate_limit('loginwa:tel:' || md5(n), 5, interval '15 minutes');
  delete from public.login_wa_requests where expires_at < now() - interval '1 day';
  insert into public.login_wa_requests (id, secret_hash, phone_typed, marketing, expires_at)
  values (p_id, p_secret_hash, n, coalesce(p_marketing, false), now() + interval '15 minutes');
end $$;

-- webhook do gateway: `optin.confirmed` com subject login.<id>. Idempotente; número diferente do digitado não entra.
create function public.login_wa_confirm(p_id uuid, p_phone text) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.login_wa_requests; v_phone text := nullif(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), '');
begin
  if v_phone is null or v_phone !~ '^[0-9]{10,15}$' then raise exception 'invalid' using errcode = 'MM005'; end if;
  select * into r from public.login_wa_requests where id = p_id for update;
  if r.id is null then return 'unknown_subject'; end if;
  if r.status <> 'pendente' then return 'stale'; end if;
  if r.expires_at < now() then return 'stale'; end if;
  if not public.login_wa_same_phone(r.phone_typed, v_phone) then
    update public.login_wa_requests set status = 'outro_numero', confirmed_at = now() where id = p_id;
    return 'blocked';
  end if;
  update public.login_wa_requests set status = 'confirmado', phone = v_phone, confirmed_at = now() where id = p_id;
  return 'applied';
end $$;

-- a tela pergunta "já mandou?": {status: pendente|expirado|outro_numero|invalido|ok, phone?, marketing?}. "ok" consome o pedido.
create function public.login_wa_claim(p_id uuid, p_secret_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.login_wa_requests;
begin
  select * into r from public.login_wa_requests where id = p_id for update;
  if r.id is null or r.secret_hash <> coalesce(p_secret_hash, '') then return jsonb_build_object('status', 'invalido'); end if;
  if r.status = 'usado' then return jsonb_build_object('status', 'invalido'); end if;
  if r.status = 'outro_numero' then return jsonb_build_object('status', 'outro_numero'); end if;
  if r.status = 'pendente' then
    return jsonb_build_object('status', case when r.expires_at < now() then 'expirado' else 'pendente' end);
  end if;
  update public.login_wa_requests set status = 'usado', used_at = now() where id = p_id;
  return jsonb_build_object('status', 'ok', 'phone', r.phone, 'marketing', r.marketing);
end $$;

-- de quem é este número? 1º: anfitrião que já confirmou avisos por este WhatsApp (número provado). 2º: conta com este telefone.
-- Telefone digitado em formulário (user_contact_phone) NÃO serve: não foi provado e abriria a conta de outra pessoa.
create function public.login_wa_user_for_phone(p_phone text) returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select w.user_id from public.host_whatsapp w join auth.users u on u.id = w.user_id
      where w.whatsapp_optin and public.login_wa_same_phone(w.whatsapp_phone, p_phone) and not coalesce(u.is_anonymous, false)
      order by w.whatsapp_optin_at desc nulls last limit 1),
    (select u.id from auth.users u where public.login_wa_same_phone(u.phone, p_phone) and not coalesce(u.is_anonymous, false)
      order by u.created_at limit 1))
$$;

-- depois da sessão emitida: guarda de quem foi o pedido (o SAIR futuro chega com o subject login.<id>) e liga os avisos
create function public.login_wa_finish(p_id uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.login_wa_requests;
begin
  select * into r from public.login_wa_requests where id = p_id;
  if r.id is null or r.status <> 'usado' or r.phone is null then raise exception 'invalid' using errcode = 'MM005'; end if;
  update public.login_wa_requests set user_id = p_user where id = p_id;
  -- a mensagem enviada diz "Quero entrar no Revela e receber os avisos do meu evento": vale como opt-in dos avisos do anfitrião
  perform public.host_whatsapp_apply_event('optin.confirmed', p_user, r.phone, now());
  -- campanhas e ofertas: só com a caixa marcada na tela (nunca pré-marcada). Número já provado pelo WhatsApp.
  if r.marketing and public.normalize_br_phone(r.phone) is not null then
    insert into public.user_contact_phone as c (user_id, phone, marketing_optin, marketing_optin_at, privacy_version)
    values (p_user, public.normalize_br_phone(r.phone), true, now(), '2026-12-09-v5')
    on conflict (user_id) do update set phone = excluded.phone, marketing_optin = true,
      marketing_optin_at = coalesce(c.marketing_optin_at, now()), marketing_revoked_at = null, updated_at = now();
  end if;
  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (p_user, 'auth.login_whatsapp', 'user', p_user::text, jsonb_build_object('marketing', r.marketing));
end $$;

-- SAIR depois de um login: o gateway manda optin.revoked com o subject do último código (login.<id>)
create function public.login_wa_revoke(p_id uuid, p_at timestamptz) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  select user_id into uid from public.login_wa_requests where id = p_id;
  if uid is null then return 'unknown_subject'; end if;
  return public.host_whatsapp_apply_event('optin.revoked', uid, null, p_at);
end $$;

revoke all on function public.login_wa_same_phone(text, text), public.login_wa_start(uuid, text, text, boolean, text),
  public.login_wa_confirm(uuid, text), public.login_wa_claim(uuid, text), public.login_wa_user_for_phone(text),
  public.login_wa_finish(uuid, uuid), public.login_wa_revoke(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.login_wa_same_phone(text, text), public.login_wa_start(uuid, text, text, boolean, text),
  public.login_wa_confirm(uuid, text), public.login_wa_claim(uuid, text), public.login_wa_user_for_phone(text),
  public.login_wa_finish(uuid, uuid), public.login_wa_revoke(uuid, timestamptz) to service_role;

-- ---------------------------------------------------------------- ritmo único de envio (regras do operador, 16/12/2026)
-- Regra 1: nunca disparos simultâneos, uma pessoa a cada 60 a 90 s. Vale para TODAS as filas (convidado e anfitrião) juntas.
-- Regra 2: espera aleatória de 3 a 5,5 s antes de cada mensagem (fica no worker, wa-dispatch.ts).
-- Uma linha só; quem envia reserva o próximo horário livre e espera até ele.
create table public.wa_pacing (
  id boolean primary key default true check (id),
  next_at timestamptz not null default now()
);
insert into public.wa_pacing (id) values (true) on conflict do nothing;
alter table public.wa_pacing enable row level security;
revoke all on public.wa_pacing from anon, authenticated;
grant select, insert, update on public.wa_pacing to service_role;

-- quanto falta (ms) para a próxima vaga
create function public.wa_pace_wait_ms() returns int
language sql stable security definer set search_path = '' as $$
  select greatest(0, ceil(extract(epoch from (p.next_at - now())) * 1000))::int from public.wa_pacing p
$$;

-- reserva a próxima vaga se ela cabe em p_max_wait_ms; devolve a espera (ms) ou null. A vaga seguinte fica 60 a 90 s depois.
create function public.wa_pace_reserve(p_max_wait_ms int) returns int
language plpgsql security definer set search_path = '' as $$
declare slot timestamptz; wait_ms int;
begin
  select greatest(next_at, now()) into slot from public.wa_pacing where id for update;
  wait_ms := greatest(0, ceil(extract(epoch from (slot - now())) * 1000))::int;
  if wait_ms > p_max_wait_ms then return null; end if;
  update public.wa_pacing set next_at = slot + make_interval(secs => 60 + random() * 30) where id;
  return wait_ms;
end $$;

revoke all on function public.wa_pace_wait_ms(), public.wa_pace_reserve(int) from public, anon, authenticated;
grant execute on function public.wa_pace_wait_ms(), public.wa_pace_reserve(int) to service_role;
