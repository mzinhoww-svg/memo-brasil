-- Link que entra já logado nas mensagens de WhatsApp ao anfitrião (aprovado pelo operador em 16/12/2026).
-- O worker cria uma chave na hora de enviar; quem toca entra direto na tela da mensagem. Uso único, vale 24 h,
-- só para quem confirmou o número (opt-in do anfitrião ativo) e só com a flag login_whatsapp ligada.
-- Vencido ou já usado: a tela pede para entrar de novo (login por WhatsApp) e depois segue para a mesma página.
-- No banco fica só o hash da chave; a chave em si só existe na mensagem.

create table public.host_login_links (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references auth.users on delete cascade,
  path text not null check (char_length(path) <= 300),
  outbox_id bigint references public.host_outbox on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create index host_login_links_expires on public.host_login_links (expires_at);
alter table public.host_login_links enable row level security;
revoke all on public.host_login_links from anon, authenticated;
grant select, insert, update, delete on public.host_login_links to service_role;

-- só caminhos do próprio site, para telas do anfitrião (nada de //outro-site nem javascript:)
create function public.host_link_path_ok(p_path text) returns boolean
language sql immutable set search_path = '' as $$
  select p_path is not null and char_length(p_path) <= 300
    and p_path ~ '^/(painel|eventos)(/[A-Za-z0-9_/-]*)?(\?[A-Za-z0-9_=&%.-]*)?$'
$$;

-- worker (service_role): cria a chave para uma mensagem da fila do anfitrião. false = manda sem link logado.
create function public.host_link_mint(p_outbox bigint, p_hash text, p_path text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if not public.login_whatsapp_available() then return false; end if;
  if not public.host_link_path_ok(p_path) or p_hash !~ '^[0-9a-f]{64}$' then return false; end if;
  select o.user_id into uid from public.host_outbox o
    join public.host_whatsapp w on w.user_id = o.user_id and w.whatsapp_optin and w.revoked_at is null
   where o.id = p_outbox;
  if uid is null then return false; end if;
  delete from public.host_login_links where expires_at < now() - interval '7 days'; -- limpeza oportunista
  insert into public.host_login_links (token_hash, user_id, path, outbox_id, expires_at)
  values (p_hash, uid, p_path, p_outbox, now() + interval '24 hours');
  return true;
end $$;

-- página /e/<chave> (via Edge Function whatsapp-login): gasta a chave uma vez.
-- {status: ok|expirado|usado|invalido, userId? (só ok), path? (ok, expirado e usado)}
create function public.host_link_consume(p_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.host_login_links;
begin
  update public.host_login_links set used_at = now()
   where token_hash = p_hash and used_at is null and expires_at > now()
  returning * into r;
  if r.token_hash is not null then
    if not public.login_whatsapp_available()
       or not exists (select 1 from public.host_whatsapp w where w.user_id = r.user_id and w.whatsapp_optin and w.revoked_at is null) then
      return jsonb_build_object('status', 'expirado', 'path', r.path);
    end if;
    insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
    values (r.user_id, 'auth.link_whatsapp', 'user', r.user_id::text, jsonb_build_object('outbox', r.outbox_id));
    return jsonb_build_object('status', 'ok', 'userId', r.user_id, 'path', r.path);
  end if;
  select * into r from public.host_login_links where token_hash = p_hash;
  if r.token_hash is null then return jsonb_build_object('status', 'invalido'); end if;
  return jsonb_build_object('status', case when r.used_at is not null then 'usado' else 'expirado' end, 'path', r.path);
end $$;

revoke all on function public.host_link_path_ok(text), public.host_link_mint(bigint, text, text), public.host_link_consume(text)
  from public, anon, authenticated;
grant execute on function public.host_link_path_ok(text), public.host_link_mint(bigint, text, text), public.host_link_consume(text)
  to service_role;
