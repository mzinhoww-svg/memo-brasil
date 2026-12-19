-- Volta a política photos_select para a definição por foto (can_see_photo).
drop policy photos_select on public.photos;
create policy photos_select on public.photos for select to authenticated using (can_see_photo(id));
drop function if exists public.photo_hosted_events();
drop function if exists public.photo_member_events(boolean);
