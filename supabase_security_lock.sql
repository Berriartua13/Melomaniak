-- ========================================================
-- ACTIVAR PROTECCIÓN REAL CON CONTRASEÑA EN SUPABASE (RLS)
-- ========================================================
-- IMPORTANTE: Ejecuta esto DESPUÉS de haber creado tu usuario único en:
--   Supabase -> Authentication -> Users -> Add user -> Create new user
--   (Marca "Auto Confirm User")
-- Y de haber desactivado el registro público en:
--   Authentication -> Sign In / Providers -> "Allow new users to sign up" (DESACTIVADO)
-- ========================================================

-- 1. Revocar acceso anónimo público (nadie podrá leer, editar ni borrar sin contraseña)
revoke all on table public.albums from anon;
grant usage on schema public to authenticated, service_role;
grant all on table public.albums to authenticated, service_role;

-- 2. Reemplazar políticas públicas por políticas exclusivas para usuarios autenticados
alter table public.albums enable row level security;

drop policy if exists "Lectura pública de álbumes" on public.albums;
drop policy if exists "Inserción pública de álbumes" on public.albums;
drop policy if exists "Actualización pública de álbumes" on public.albums;
drop policy if exists "Borrado público de álbumes" on public.albums;

drop policy if exists "Lectura autenticada de álbumes" on public.albums;
create policy "Lectura autenticada de álbumes" on public.albums
  for select to authenticated using (true);

drop policy if exists "Inserción autenticada de álbumes" on public.albums;
create policy "Inserción autenticada de álbumes" on public.albums
  for insert to authenticated with check (true);

drop policy if exists "Actualización autenticada de álbumes" on public.albums;
create policy "Actualización autenticada de álbumes" on public.albums
  for update to authenticated using (true) with check (true);

drop policy if exists "Borrado autenticado de álbumes" on public.albums;
create policy "Borrado autenticado de álbumes" on public.albums
  for delete to authenticated using (true);
