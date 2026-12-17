-- Tela "Régua" no Master (só master): por etapa da régua de WhatsApp do anfitrião, quantos receberam, quantos compraram depois e
-- quantos pediram SAIR depois; e uma chave liga/desliga por etapa.
--
-- A chave NÃO envia nada. Ela só decide se a etapa entra na fila:
--   * desligada: cada mensagem nova dessa etapa já nasce cancelada (last_error = 'etapa_desligada') e as que estavam na fila
--     são canceladas na hora de desligar;
--   * ligada de novo: só mensagens novas entram; as canceladas não voltam (sem rajada acumulada).
-- O envio continua só pela fila do gateway, com a vaga de 60 a 90 s e a espera de 3 a 5,5 s. Nenhuma função daqui chama o gateway.
--
-- Onde fica a chave: feature_flags com a chave 'regua.<kind>' (auditada pelo gatilho feature_flags_audit, com motivo).
-- Sem linha = ligada (as etapas que já existem continuam como estão).

-- ---------------------------------------------------------------- etapa ligada?
create function public.regua_etapa_ligada(p_kind text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select f.enabled from public.feature_flags f where f.key = 'regua.' || p_kind), true)
$$;
revoke all on function public.regua_etapa_ligada(text) from public, anon, authenticated;

-- ---------------------------------------------------------------- etapa desligada: a mensagem já nasce cancelada
create function public.host_outbox_regua_gate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'pendente' and not public.regua_etapa_ligada(new.kind) then
    new.status := 'cancelado';
    new.last_error := 'etapa_desligada';
  end if;
  return new;
end $$;
revoke all on function public.host_outbox_regua_gate() from public, anon, authenticated;
create trigger host_outbox_regua_gate before insert on public.host_outbox for each row execute function public.host_outbox_regua_gate();

-- ---------------------------------------------------------------- etapas conhecidas (ordem da tela)
create function public.regua_etapas() returns text[]
language sql immutable set search_path = '' as $$
  select array['ativ_criado', 'oferta_presente', 'ativ_3d', 'ativ_vespera', 'ativ_limite', 'pedido_1h', 'pedido_24h']
$$;

-- ---------------------------------------------------------------- números por etapa
-- p_days: últimos N dias pelo envio (null = desde o começo). "Compraram" = pagamento pago do mesmo evento depois do envio.
-- "Pediram SAIR" = desligou os avisos do WhatsApp depois do envio. "Saíram das ofertas" = desmarcou a caixa de ofertas depois.
create function public.admin_regua(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare since timestamptz; steps jsonb;
begin
  if not public.is_master() then raise exception 'forbidden' using errcode = 'MM004'; end if;
  if p_days is not null and (p_days < 1 or p_days > 3650) then raise exception 'invalid' using errcode = 'MM005'; end if;
  since := case when p_days is null then '-infinity'::timestamptz else now() - make_interval(days => p_days) end;

  with kinds as (
    select k as kind, ord from unnest(public.regua_etapas()) with ordinality as t(k, ord)
    union all
    select distinct o.kind, 100 from public.host_outbox o where o.kind <> all (public.regua_etapas()) and o.kind <> 'ativ_dia_seguinte'
  ), base as (
    select o.*, (coalesce(e.is_test, false) or coalesce(p.is_test, false)) as test
    from public.host_outbox o
    join public.events e on e.id = o.event_id
    left join public.profiles p on p.id = o.user_id
  ), sent as (
    select b.kind, b.user_id, b.event_id, b.sent_at,
           exists (select 1 from public.payment_orders po where po.event_id = b.event_id and po.status = 'pago' and po.paid_at >= b.sent_at) as bought,
           (select coalesce(sum(po.amount_cents), 0) from public.payment_orders po where po.event_id = b.event_id and po.status = 'pago' and po.paid_at >= b.sent_at) as bought_cents,
           exists (select 1 from public.host_whatsapp w where w.user_id = b.user_id and not w.whatsapp_optin and w.revoked_at >= b.sent_at) as sair,
           exists (select 1 from public.user_contact_phone c where c.user_id = b.user_id and not c.marketing_optin and c.marketing_revoked_at >= b.sent_at) as left_offers
    from base b
    where b.status = 'enviado' and not b.test and b.sent_at >= since
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'kind', k.kind,
           'enabled', public.regua_etapa_ligada(k.kind),
           'changedAt', (select f.updated_at from public.feature_flags f where f.key = 'regua.' || k.kind),
           'sent', (select count(*) from sent s where s.kind = k.kind),
           'hosts', (select count(distinct s.user_id) from sent s where s.kind = k.kind),
           'bought', (select count(*) from sent s where s.kind = k.kind and s.bought),
           'boughtCents', (select coalesce(sum(s.bought_cents), 0) from sent s where s.kind = k.kind and s.bought),
           'sair', (select count(*) from sent s where s.kind = k.kind and s.sair),
           'leftOffers', (select count(*) from sent s where s.kind = k.kind and s.left_offers),
           'lastSentAt', (select max(s.sent_at) from sent s where s.kind = k.kind),
           'pending', (select count(*) from base b where b.kind = k.kind and b.status = 'pendente' and not b.test),
           'cancelled', (select count(*) from base b where b.kind = k.kind and b.status = 'cancelado' and not b.test
                           and coalesce(b.sent_at, b.created_at) >= since),
           'failed', (select count(*) from base b where b.kind = k.kind and b.status = 'falhou' and not b.test and b.created_at >= since)
         ) order by k.ord, k.kind), '[]'::jsonb)
    into steps
  from kinds k;

  return jsonb_build_object(
    'days', p_days,
    'gatewayOn', exists (select 1 from public.feature_flags f where f.key = 'whatsapp_avisos' and f.enabled),
    'steps', steps);
end $$;
revoke all on function public.admin_regua(int) from public, anon;
grant execute on function public.admin_regua(int) to authenticated;

-- ---------------------------------------------------------------- liga/desliga uma etapa (com motivo, auditado)
create function public.admin_regua_set(p_kind text, p_enabled boolean, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare why text := btrim(coalesce(p_reason, '')); cancelled int := 0;
begin
  if not public.is_master() then raise exception 'forbidden' using errcode = 'MM004'; end if;
  if char_length(why) < 10 or char_length(why) > 500 then raise exception 'reasonrequired' using errcode = 'MM011'; end if;
  if p_enabled is null or p_kind is null or p_kind !~ '^[a-z0-9_]{1,32}$'
     or not (p_kind = any (public.regua_etapas()) or exists (select 1 from public.host_outbox o where o.kind = p_kind)) then
    raise exception 'invalid' using errcode = 'MM005';
  end if;
  perform set_config('mm.audit_reason', why, true);
  insert into public.feature_flags (key, enabled, rollout, updated_by) values ('regua.' || p_kind, p_enabled, '{}', auth.uid())
  on conflict (key) do update set enabled = excluded.enabled, updated_by = excluded.updated_by;
  if not p_enabled then
    update public.host_outbox set status = 'cancelado', last_error = 'etapa_desligada'
    where kind = p_kind and status = 'pendente';
    get diagnostics cancelled = row_count;
  end if;
  return jsonb_build_object('kind', p_kind, 'enabled', p_enabled, 'cancelled', cancelled);
end $$;
revoke all on function public.admin_regua_set(text, boolean, text) from public, anon;
grant execute on function public.admin_regua_set(text, boolean, text) to authenticated;
