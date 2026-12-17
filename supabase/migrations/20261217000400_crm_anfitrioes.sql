-- CRM dos anfitriões no Master: SÓ LEITURA. ADITIVA (não muda tabela nenhuma).
--
-- Uma lista de quem criou evento, com o que o Revela já guarda sobre cada um: eventos e plano, WhatsApp confirmado (host_whatsapp),
-- caixa de ofertas marcada (user_contact_phone.marketing_optin) ou SAIR, descontos (upgrade_offers: presente de boas-vindas e oferta
-- do limite), mensagens da régua (host_outbox) e pagamentos. Telefone é dado pessoal: as duas funções são SÓ do master (MM004 para
-- support, auditor e o resto). Nada aqui envia mensagem; envio continua só pela fila do gateway, no ritmo de sempre.
--
-- admin_crm_hosts(limit, offset, busca, filtro)  lista paginada + contagens dos filtros
-- admin_crm_host(user)                           ficha de um anfitrião: eventos com plano e oferta, mensagens e pagamentos
--
-- Filtros: whatsapp (confirmado) · sem_whatsapp (nunca confirmou) · saiu (mandou SAIR) · ofertas (caixa marcada) · oferta_ativa
--          (desconto valendo agora) · pagantes (algum pedido pago) · gratis (nenhum pedido pago).

-- estado de uma oferta, em uma palavra: ativa | usada | vencida
create function public.crm_offer_state(o public.upgrade_offers) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when o.redeemed_at is not null then 'usada'
    when o.expires_at > now() and (select source from public.effective_entitlement(o.event_id)) = 'gratis' then 'ativa'
    else 'vencida' end
$$;
revoke all on function public.crm_offer_state(public.upgrade_offers) from public, anon, authenticated;

-- ---------------------------------------------------------------- lista
create function public.admin_crm_hosts(p_limit int default 25, p_offset int default 0, p_search text default null, p_filter text default null)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare lim int := least(greatest(coalesce(p_limit, 25), 1), 100); off int := greatest(coalesce(p_offset, 0), 0);
        q text := nullif(left(btrim(coalesce(p_search, '')), 80), '');
        pat text; digits text; total bigint; items jsonb; summary jsonb;
begin
  if not public.is_master() then raise exception 'forbidden' using errcode = 'MM004'; end if;
  if p_filter is not null and p_filter not in ('whatsapp', 'sem_whatsapp', 'saiu', 'ofertas', 'oferta_ativa', 'pagantes', 'gratis') then
    raise exception 'invalid' using errcode = 'MM005';
  end if;
  pat := case when q is null then null else '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%' end;
  digits := nullif(regexp_replace(coalesce(q, ''), '[^0-9]', '', 'g'), '');
  if length(digits) < 4 then digits := null; end if;

  with hosts as (
    select e.host_id as uid, count(*) as events_count,
           count(*) filter (where now() < public.event_end(e.start_at, e.duration_hours, e.ended_at)) as active_events,
           max(e.created_at) as last_event_created
      from public.events e
     where e.deleted_at is null and not e.is_test
     group by e.host_id
  ), base as (
    select h.*, pr.display_name, u.email, coalesce(u.raw_app_meta_data ->> 'provider', 'anonymous') as provider, u.created_at as account_at,
           u.last_sign_in_at,
           w.whatsapp_phone, coalesce(w.whatsapp_optin, false) as wa_on, w.whatsapp_optin_at, w.revoked_at as wa_revoked_at,
           c.phone as contact_phone, coalesce(c.marketing_optin, false) as mk_on, c.marketing_optin_at, c.marketing_revoked_at,
           (select count(*) from public.payment_orders po where po.host_id = h.uid and po.status = 'pago') as paid_count,
           (select coalesce(sum(po.amount_cents), 0) from public.payment_orders po where po.host_id = h.uid and po.status = 'pago') as paid_cents,
           exists (select 1 from public.upgrade_offers o join public.events e on e.id = o.event_id
                    where e.host_id = h.uid and e.deleted_at is null and public.crm_offer_state(o) = 'ativa') as offer_on
      from hosts h
      join public.profiles pr on pr.id = h.uid
      left join auth.users u on u.id = h.uid
      left join public.host_whatsapp w on w.user_id = h.uid
      left join public.user_contact_phone c on c.user_id = h.uid
     where not coalesce(pr.is_test, false)
  ), searched as (
    select * from base b
     where q is null or b.display_name ilike pat or b.email ilike pat
        or (digits is not null and (b.whatsapp_phone like '%' || digits || '%' or b.contact_phone like '%' || digits || '%'))
        or exists (select 1 from public.events e where e.host_id = b.uid and e.deleted_at is null and (e.title ilike pat or e.code = upper(q)))
  ), f as (
    select * from searched s
     where p_filter is null
        or (p_filter = 'whatsapp' and s.wa_on)
        or (p_filter = 'sem_whatsapp' and not s.wa_on and s.wa_revoked_at is null)
        or (p_filter = 'saiu' and not s.wa_on and s.wa_revoked_at is not null)
        or (p_filter = 'ofertas' and s.mk_on)
        or (p_filter = 'oferta_ativa' and s.offer_on)
        or (p_filter = 'pagantes' and s.paid_count > 0)
        or (p_filter = 'gratis' and s.paid_count = 0)
  )
  select (select count(*) from f),
         (select jsonb_build_object(
            'total', count(*),
            'whatsapp', count(*) filter (where wa_on),
            'sem_whatsapp', count(*) filter (where not wa_on and wa_revoked_at is null),
            'saiu', count(*) filter (where not wa_on and wa_revoked_at is not null),
            'ofertas', count(*) filter (where mk_on),
            'oferta_ativa', count(*) filter (where offer_on),
            'pagantes', count(*) filter (where paid_count > 0),
            'gratis', count(*) filter (where paid_count = 0)) from searched),
         coalesce(jsonb_agg(jsonb_build_object(
            'userId', x.uid, 'name', x.display_name, 'email', x.email, 'provider', x.provider,
            'accountAt', x.account_at, 'lastSignInAt', x.last_sign_in_at,
            'eventsCount', x.events_count, 'activeEvents', x.active_events,
            'lastEvent', (select jsonb_build_object('id', e.id, 'code', e.code, 'title', e.title, 'startAt', e.start_at,
                                   'endAt', public.event_end(e.start_at, e.duration_hours, e.ended_at),
                                   'planCode', ent.plan_code, 'planName', pl.name, 'source', ent.source)
                            from public.events e cross join lateral public.effective_entitlement(e.id) ent
                            left join public.plans pl on pl.code = ent.plan_code
                           where e.host_id = x.uid and e.deleted_at is null and not e.is_test
                           order by e.created_at desc limit 1),
            'whatsapp', jsonb_build_object('state', case when x.wa_on then 'confirmado' when x.wa_revoked_at is not null then 'saiu' else 'nao' end,
                                           'phone', x.whatsapp_phone, 'at', coalesce(x.whatsapp_optin_at, x.wa_revoked_at)),
            'offersOptin', jsonb_build_object('on', x.mk_on, 'phone', x.contact_phone, 'at', x.marketing_optin_at, 'revokedAt', x.marketing_revoked_at),
            'offer', (select jsonb_build_object('kind', case when o.limit_reached_at is not null then 'limite' else o.kind end, 'percent', o.percent,
                                   'expiresAt', o.expires_at, 'state', public.crm_offer_state(o), 'eventCode', e.code)
                        from public.upgrade_offers o join public.events e on e.id = o.event_id
                       where e.host_id = x.uid and e.deleted_at is null
                       order by (public.crm_offer_state(o) = 'ativa') desc, o.created_at desc limit 1),
            'messages', (select jsonb_build_object('sent', count(*) filter (where m.status = 'enviado'),
                                   'pending', count(*) filter (where m.status = 'pendente'),
                                   'lastKind', (array_agg(m.kind order by m.sent_at desc) filter (where m.status = 'enviado'))[1],
                                   'lastSentAt', max(m.sent_at))
                           from public.host_outbox m where m.user_id = x.uid),
            'payments', jsonb_build_object('paid', x.paid_count, 'paidCents', x.paid_cents)
          ) order by x.last_event_created desc, x.uid), '[]'::jsonb)
    into total, summary, items
    from (select * from f order by last_event_created desc, uid limit lim offset off) x;

  return jsonb_build_object('total', total, 'summary', summary, 'items', items);
end $$;
revoke all on function public.admin_crm_hosts(int, int, text, text) from public, anon;
grant execute on function public.admin_crm_hosts(int, int, text, text) to authenticated;

-- ---------------------------------------------------------------- ficha de um anfitrião
create function public.admin_crm_host(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare head jsonb;
begin
  if not public.is_master() then raise exception 'forbidden' using errcode = 'MM004'; end if;
  if p_user is null then raise exception 'invalid' using errcode = 'MM005'; end if;
  select jsonb_build_object(
      'userId', pr.id, 'name', pr.display_name, 'email', u.email, 'provider', coalesce(u.raw_app_meta_data ->> 'provider', 'anonymous'),
      'accountAt', u.created_at, 'lastSignInAt', u.last_sign_in_at,
      'whatsapp', jsonb_build_object('state', case when coalesce(w.whatsapp_optin, false) then 'confirmado' when w.revoked_at is not null then 'saiu' else 'nao' end,
                                     'phone', w.whatsapp_phone, 'optinAt', w.whatsapp_optin_at, 'revokedAt', w.revoked_at),
      'offersOptin', jsonb_build_object('on', coalesce(c.marketing_optin, false), 'phone', c.phone, 'at', c.marketing_optin_at, 'revokedAt', c.marketing_revoked_at),
      'deletionRequested', exists (select 1 from public.account_deletion_requests d where d.user_id = pr.id and d.processed_at is null))
    into head
    from public.profiles pr
    left join auth.users u on u.id = pr.id
    left join public.host_whatsapp w on w.user_id = pr.id
    left join public.user_contact_phone c on c.user_id = pr.id
   where pr.id = p_user and exists (select 1 from public.events e where e.host_id = pr.id and e.deleted_at is null);
  if head is null then raise exception 'notfound' using errcode = 'MM005'; end if;

  return head || jsonb_build_object(
    'events', coalesce((select jsonb_agg(jsonb_build_object(
        'id', e.id, 'code', e.code, 'title', e.title, 'isTest', e.is_test, 'createdAt', e.created_at, 'startAt', e.start_at,
        'endAt', public.event_end(e.start_at, e.duration_hours, e.ended_at),
        'active', now() < public.event_end(e.start_at, e.duration_hours, e.ended_at),
        'planCode', ent.plan_code, 'planName', pl.name, 'source', ent.source,
        'guests', (select count(*) from public.participants p where p.event_id = e.id and p.user_id <> e.host_id),
        'offer', (select jsonb_build_object('kind', case when o.limit_reached_at is not null then 'limite' else o.kind end, 'percent', o.percent,
                         'createdAt', o.created_at, 'expiresAt', o.expires_at, 'redeemedAt', o.redeemed_at, 'state', public.crm_offer_state(o))
                    from public.upgrade_offers o where o.event_id = e.id)
      ) order by e.created_at desc)
      from public.events e cross join lateral public.effective_entitlement(e.id) ent left join public.plans pl on pl.code = ent.plan_code
      where e.host_id = p_user and e.deleted_at is null), '[]'::jsonb),
    'messages', coalesce((select jsonb_agg(jsonb_build_object(
        'kind', m.kind, 'status', m.status, 'eventCode', e.code, 'eventTitle', e.title, 'sendAfter', m.send_after, 'sentAt', m.sent_at,
        'attempts', m.attempts, 'error', m.last_error) order by coalesce(m.sent_at, m.send_after) desc)
      from (select * from public.host_outbox where user_id = p_user order by coalesce(sent_at, send_after) desc limit 100) m
      join public.events e on e.id = m.event_id), '[]'::jsonb),
    'payments', coalesce((select jsonb_agg(jsonb_build_object(
        'id', po.id, 'eventCode', e.code, 'planCode', po.plan_code, 'amountCents', po.amount_cents, 'status', po.status,
        'createdAt', po.created_at, 'paidAt', po.paid_at, 'withOffer', po.offer_id is not null) order by po.created_at desc)
      from (select * from public.payment_orders where host_id = p_user order by created_at desc limit 50) po
      left join public.events e on e.id = po.event_id), '[]'::jsonb));
end $$;
revoke all on function public.admin_crm_host(uuid) from public, anon;
grant execute on function public.admin_crm_host(uuid) to authenticated;
