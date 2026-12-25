-- ========================================================
-- ESQUEMA DE BASE DE DATOS PARA MELOMANIAK EN SUPABASE
-- ========================================================
-- Instrucciones:
-- 1. Entra a tu proyecto en https://supabase.com
-- 2. Ve a la sección "SQL Editor" en el menú lateral izquierdo.
-- 3. Crea una "New Query", pega todo este código y pulsa "Run".
-- ========================================================

-- 1. Crear tabla para almacenar los álbumes y sus valoraciones
create table if not exists public.albums (
  id text primary key,
  artist text not null,
  title text not null,
  country text default '',
  country_code text default '',
  is_complete_discography boolean default false,
  release_date text default '',
  release_year integer,
  review_date text default '',
  cover_url text default '',
  tracks jsonb default '[]'::jsonb,
  average_rating numeric,
  is_unrated boolean default false,
  artist_image text default '',
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- 2. Crear índices para búsquedas rápidas por artista o país
create index if not exists idx_albums_artist on public.albums(artist);
create index if not exists idx_albums_country on public.albums(country);
create index if not exists idx_albums_year on public.albums(release_year);

-- 3. Conceder permisos explícitos de tabla y esquema a los roles de Supabase
grant usage on schema public to anon, authenticated, service_role;
grant all on table public.albums to anon, authenticated, service_role;

-- 4. Habilitar Seguridad a Nivel de Fila (Row Level Security)
alter table public.albums enable row level security;

-- 5. Políticas para permitir acceso completo con la clave pública (anon / publishable)
drop policy if exists "Lectura pública de álbumes" on public.albums;
create policy "Lectura pública de álbumes" on public.albums
  for select using (true);

drop policy if exists "Inserción pública de álbumes" on public.albums;
create policy "Inserción pública de álbumes" on public.albums
  for insert with check (true);

drop policy if exists "Actualización pública de álbumes" on public.albums;
create policy "Actualización pública de álbumes" on public.albums
  for update using (true) with check (true);

drop policy if exists "Borrado público de álbumes" on public.albums;
create policy "Borrado público de álbumes" on public.albums
  for delete using (true);

-- 6. Habilitar Realtime para que los cambios se sincronicen al instante en todos tus dispositivos
do $$
begin
  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and tablename = 'albums'
  ) then
    alter publication supabase_realtime add table public.albums;
  end if;
end $$;
