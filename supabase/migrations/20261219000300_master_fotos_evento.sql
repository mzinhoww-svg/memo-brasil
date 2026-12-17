-- Master · fotos de qualquer festa. O master abre um evento no console e vê TODAS as fotos que chegaram,
-- independente de ser anfitrião, de o evento já ter revelado ou de a foto estar oculta/removida pela moderação.
-- Só o master (fotos são dado pessoal dos convidados); support e auditor continuam sem ver fotografias.
-- Cada abertura da primeira página fica na trilha de auditoria ('view.event_photos').

-- (1) Storage: o master pode ler/assinar URL de qualquer objeto do bucket de fotos. Políticas permissivas somam (OR)
--     com "event_photos_select", então anfitrião e convidado seguem exatamente como antes.
drop policy if exists "event_photos_select_master" on storage.objects;
create policy "event_photos_select_master" on storage.objects for select to authenticated
  using (bucket_id = 'event-photos' and public.is_master());

-- (2) Lista paginada das fotos de um evento (mais novas primeiro). Fotos apagadas (deleted_at) e envios que não terminaram ficam de fora.
create or replace function public.admin_event_photos(p_event uuid, p_limit int default 60, p_offset int default 0)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  ev record;
  lim int := least(greatest(coalesce(p_limit, 60), 1), 200);
  off int := greatest(coalesce(p_offset, 0), 0);
  out jsonb;
begin
  if not public.is_master() then raise exception 'forbidden' using errcode = 'MM004'; end if;
  select e.id, e.title, e.host_name, e.start_at, e.deleted_at, e.revealed_at into ev from public.events e where e.id = p_event;
  if ev.id is null then raise exception 'invalid' using errcode = 'MM005'; end if;
  if off = 0 then perform public.admin_log('view.event_photos', 'event', ev.id::text, null, ev.id); end if;

  select jsonb_build_object(
    'event', jsonb_build_object('id', ev.id, 'title', ev.title, 'hostName', ev.host_name, 'startAt', ev.start_at, 'deletedAt', ev.deleted_at, 'revealedAt', ev.revealed_at),
    'total', (select count(*) from public.photos ph where ph.event_id = ev.id and ph.deleted_at is null and ph.upload_status = 'pronta'),
    'counts', (select jsonb_build_object(
                 'visivel', count(*) filter (where ph.status = 'visivel'),
                 'oculta', count(*) filter (where ph.status = 'oculta'),
                 'removida', count(*) filter (where ph.status = 'removida'))
               from public.photos ph where ph.event_id = ev.id and ph.deleted_at is null and ph.upload_status = 'pronta'),
    'limit', lim, 'offset', off,
    'photos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'path', p.storage_path, 'author', p.author_name, 'moment', p.moment, 'caption', p.caption,
               'status', p.status, 'reports', p.reports, 'highlighted', p.highlighted,
               'createdAt', p.created_at, 'capturedAt', p.captured_at) order by p.created_at desc, p.id desc)
      from (select * from public.photos ph
            where ph.event_id = ev.id and ph.deleted_at is null and ph.upload_status = 'pronta'
            order by ph.created_at desc, ph.id desc limit lim offset off) p), '[]'::jsonb))
  into out;
  return out;
end $$;
revoke execute on function public.admin_event_photos(uuid, int, int) from public, anon;
grant execute on function public.admin_event_photos(uuid, int, int) to authenticated;
