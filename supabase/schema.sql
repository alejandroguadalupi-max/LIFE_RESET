-- LIFE RESET · esquema de Supabase
-- Pégalo entero en Supabase → SQL Editor → New query → Run. Se puede ejecutar varias veces sin problema.
--
-- Cada usuario tiene UNA fila con todos sus datos (el mismo documento JSON que la app guarda en el navegador).
-- "rev" es un contador de versión: la app solo sobrescribe si nadie lo ha cambiado desde su última lectura,
-- así dos dispositivos no se pisan los datos sin avisar.

create table if not exists public.life_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb       not null,
  rev        bigint      not null default 1,
  updated_at timestamptz not null default now()
);

-- Límite de tamaño razonable por usuario (2 MB) para evitar abusos.
alter table public.life_data drop constraint if exists life_data_size;
alter table public.life_data add constraint life_data_size check (pg_column_size(data) < 2000000);

-- Seguridad: cada persona solo puede ver y modificar SU fila.
alter table public.life_data enable row level security;

drop policy if exists "Leer mis datos" on public.life_data;
create policy "Leer mis datos" on public.life_data
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Crear mis datos" on public.life_data;
create policy "Crear mis datos" on public.life_data
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Actualizar mis datos" on public.life_data;
create policy "Actualizar mis datos" on public.life_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Borrar mis datos" on public.life_data;
create policy "Borrar mis datos" on public.life_data
  for delete to authenticated using ((select auth.uid()) = user_id);

-- updated_at siempre lo pone el servidor.
create or replace function public.life_data_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists life_data_touch on public.life_data;
create trigger life_data_touch before insert or update on public.life_data
  for each row execute function public.life_data_touch();

-- Permite que la propia persona borre su cuenta desde la app (derecho de supresión, RGPD).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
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
