-- Desempenho do álbum: a política photos_select chamava can_see_photo(id) UMA VEZ POR FOTO (relê foto e evento e chama is_member/is_revealed).
-- No teste de carga (100 convidados, 1.100 fotos) a listagem estourava o tempo (57014). A regra é a mesma, mas decidida por EVENTO
-- (subconsulta não correlacionada, avaliada uma vez): eventos que a pessoa organiza, e eventos em que é membro e já foi revelado,
-- separados por everyone_sees_all. can_see_photo continua existindo (usada pelo Storage e por outras rotinas).
-- Reversão: supabase/ops/rollback_photos_select_por_evento.sql

create or replace function public.photo_hosted_events() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select e.id from public.events e
   where e.host_id = (select auth.uid()) and e.deleted_at is null
     and (e.retention_policy is null or now() < public.event_end(e.start_at, e.duration_hours, e.ended_at) + interval '90 days')
$$;

create or replace function public.photo_member_events(p_all boolean) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select e.id from public.events e join public.participants p on p.event_id = e.id
   where p.user_id = (select auth.uid()) and p.blocked_at is null and e.deleted_at is null
     and (e.retention_policy is null or now() < public.event_end(e.start_at, e.duration_hours, e.ended_at) + interval '90 days')
     and (not e.reveal_enabled or e.revealed_at is not null or now() >= e.reveal_at)
     and e.everyone_sees_all = p_all
$$;

revoke all on function public.photo_hosted_events(), public.photo_member_events(boolean) from public, anon;
grant execute on function public.photo_hosted_events(), public.photo_member_events(boolean) to authenticated;

drop policy photos_select on public.photos;
create policy photos_select on public.photos for select to authenticated using (
  deleted_at is null and upload_status = 'pronta' and status <> 'removida' and (
    event_id in (select public.photo_hosted_events())
    or (status = 'visivel' and (
         event_id in (select public.photo_member_events(true))
         or (author_id = (select auth.uid()) and event_id in (select public.photo_member_events(false)))))));
