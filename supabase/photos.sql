-- LIFE RESET · fotos del diario. Pégalo en Supabase → SQL Editor → New query → Run.
-- Fotos del diario (Supabase Storage). Carpeta privada por usuario: photos/<user_id>/<foto>.jpg
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "life-reset: ver mis fotos" on storage.objects;
create policy "life-reset: ver mis fotos" on storage.objects
  for select to authenticated using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "life-reset: subir mis fotos" on storage.objects;
create policy "life-reset: subir mis fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "life-reset: cambiar mis fotos" on storage.objects;
create policy "life-reset: cambiar mis fotos" on storage.objects
  for update to authenticated using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "life-reset: borrar mis fotos" on storage.objects;
create policy "life-reset: borrar mis fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid()::text));
