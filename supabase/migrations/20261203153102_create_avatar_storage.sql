-- Üks privaatne JPEG kasutaja kohta; faili sisu muudetakse ainult Storage API kaudu.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg']);

create policy avatars_manage_own on storage.objects
  for all to authenticated
  using (
    bucket_id = 'avatars'
    and name = (select auth.uid())::text || '/avatar.jpg'
    and exists (select 1 from public.profiles where id = (select auth.uid()))
  )
  with check (
    bucket_id = 'avatars'
    and name = (select auth.uid())::text || '/avatar.jpg'
    and exists (select 1 from public.profiles where id = (select auth.uid()))
  );

commit;
