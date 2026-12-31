-- Cortesia do plano ate150 ao evento "Emy & Igor" (a6f450a8-768e-48bf-aeed-734b73fa5c9e), com 150 convidados e 10 poses por convidado.
-- Já aplicada à mão em produção em 2026-12-21; esta migration registra a mudança no repositório e é idempotente
-- (não duplica o direito nem a auditoria e não faz nada onde o evento não existe, como em bases locais).
--
-- Espelha admin_grant_courtesy, que exige sessão Master (auth.uid()) e não roda numa migration. De propósito NÃO chama
-- entitlement_raise_limits: ela subiria as poses para o teto do plano (36) e o pedido é 10.
-- O direito guarda o teto do plano (150 convidados, 36 poses); events.capacity/shots_per_person guardam o valor em uso.

do $$
declare
  ev constant uuid := 'a6f450a8-768e-48bf-aeed-734b73fa5c9e';
  why constant text := 'Cortesia plano ate150 concedida a pedido do administrador';
  pl public.plans;
  ent_id uuid;
begin
  if not exists (select 1 from public.events where id = ev and deleted_at is null) then
    return;
  end if;

  select * into pl from public.plans where code = 'ate150';
  if not found then
    raise exception 'plano ate150 inexistente';
  end if;

  if not exists (
    select 1 from public.event_entitlements
     where event_id = ev and plan_code = 'ate150' and source = 'cortesia' and status = 'ativo'
  ) then
    insert into public.event_entitlements (event_id, plan_code, max_guests, max_shots, source, env, reason)
    values (ev, pl.code, pl.max_guests, pl.max_shots, 'cortesia', 'nenhum', why)
    returning id into ent_id;

    insert into public.audit_logs (actor_role, event_id, action, target_type, target_id, reason, detail)
    values ('master', ev, 'entitlement.courtesy_granted', 'event', ev::text, why,
            jsonb_build_object('entitlementId', ent_id, 'plan', pl.code, 'maxGuests', pl.max_guests, 'maxShots', pl.max_shots));
  end if;

  update public.events set capacity = 150, shots_per_person = 10
   where id = ev and (capacity is distinct from 150 or shots_per_person is distinct from 10);
end $$;
