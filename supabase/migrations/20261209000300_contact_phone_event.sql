-- Número guardado na conta: o evento de origem (first_event_id) não pode ficar vazio. ADITIVA.
--
-- Em produção, o primeiro número guardado chegou sem o evento (o cliente mandou p_event nulo). O banco passa a resolver sozinho:
--   * p_event válido (evento existente e não excluído) continua valendo;
--   * sem ele, usa o evento mais recente em que a pessoa é participante não bloqueada;
--   * numa nova gravação, só preenche first_event_id se ainda estiver vazio (a origem é a primeira, não a última).
-- E preenche, pelo mesmo critério, as linhas já gravadas sem evento.

create or replace function public.save_my_phone(p_phone text, p_marketing boolean default null, p_event uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  n text := public.normalize_br_phone(p_phone);
  ev uuid;
begin
  if uid is null then raise exception 'unauthenticated' using errcode = '42501'; end if;
  if n is null then raise exception 'invalid' using errcode = 'MM005'; end if;
  ev := coalesce(
    (select id from public.events where id = p_event and deleted_at is null),
    (select p.event_id from public.participants p join public.events e on e.id = p.event_id
      where p.user_id = uid and p.blocked_at is null and e.deleted_at is null order by p.joined_at desc limit 1));
  insert into public.user_contact_phone as c (user_id, phone, first_event_id, marketing_optin, marketing_optin_at, privacy_version)
  values (uid, n, ev, coalesce(p_marketing, false), case when p_marketing then now() end, '2026-12-09-v5')
  on conflict (user_id) do update set
    phone = excluded.phone,
    first_event_id = coalesce(c.first_event_id, excluded.first_event_id),
    privacy_version = excluded.privacy_version,
    marketing_optin = coalesce(p_marketing, c.marketing_optin),
    marketing_optin_at = case when p_marketing and not c.marketing_optin then now() else c.marketing_optin_at end,
    marketing_revoked_at = case when p_marketing is false and c.marketing_optin then now()
                                when p_marketing then null else c.marketing_revoked_at end,
    updated_at = now();
end $$;

revoke all on function public.save_my_phone(text, boolean, uuid) from public, anon;
grant execute on function public.save_my_phone(text, boolean, uuid) to authenticated;

-- linhas já gravadas sem evento: o primeiro evento em que a pessoa entrou até o momento da gravação (senão, o primeiro de todos)
update public.user_contact_phone c set first_event_id = coalesce(
    (select p.event_id from public.participants p join public.events e on e.id = p.event_id
      where p.user_id = c.user_id and e.deleted_at is null and p.joined_at <= c.created_at order by p.joined_at desc limit 1),
    (select p.event_id from public.participants p join public.events e on e.id = p.event_id
      where p.user_id = c.user_id and e.deleted_at is null order by p.joined_at limit 1))
where c.first_event_id is null;
