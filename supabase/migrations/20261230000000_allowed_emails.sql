-- DulceCostos · Sweet Factory
-- Lista blanca de correos autorizados para usar la aplicación.
--
-- · `allowed_emails` solo se administra desde el dashboard de Supabase
--   (Table Editor). La app no puede leerla ni editarla.
-- · Un trigger impide registrar cuentas cuyo correo no esté en la lista.
-- · Las políticas RLS exigen que el correo siga autorizado: al eliminar un
--   correo de la lista, esa persona pierde acceso a sus datos de inmediato.
--
-- Los correos se guardan normalizados (minúsculas y sin espacios).
-- Este script se puede volver a ejecutar sin problema.

create table if not exists public.allowed_emails (
  email text primary key,
  note text,
  created_at timestamptz not null default now(),
  constraint allowed_emails_email_no_vacio check (email <> '')
);

create or replace function public.normalize_allowed_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.email := lower(btrim(new.email));
  return new;
end;
$$;

drop trigger if exists normalize_allowed_email on public.allowed_emails;
create trigger normalize_allowed_email
  before insert or update of email on public.allowed_emails
  for each row execute function public.normalize_allowed_email();

alter table public.allowed_emails enable row level security;
revoke all on public.allowed_emails from anon, authenticated;

-- Cuenta administradora actual. Agrega o quita correos desde
-- Table Editor → allowed_emails.
insert into public.allowed_emails (email, note)
values ('seeddefi199@gmail.com', 'Administrador')
on conflict (email) do nothing;

-- ¿Está autorizado este correo?
create or replace function public.is_email_allowed(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select candidate is not null
    and exists (
      select 1
      from public.allowed_emails a
      where a.email = lower(btrim(candidate))
    );
$$;

revoke all on function public.is_email_allowed(text) from public;
grant execute on function public.is_email_allowed(text) to authenticated;

-- La app consulta esta función al iniciar sesión para mostrar un aviso claro
-- cuando el correo ya no está autorizado.
create or replace function public.current_email_is_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_email_allowed((select auth.jwt() ->> 'email'));
$$;

revoke all on function public.current_email_is_allowed() from public;
grant execute on function public.current_email_is_allowed() to authenticated;

-- Bloquea el registro de cuentas cuyo correo no esté en la lista.
create or replace function public.enforce_allowed_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_email_allowed(new.email) then
    raise exception 'Correo no autorizado para crear una cuenta.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_allowed_signup on auth.users;
create trigger enforce_allowed_signup
  before insert on auth.users
  for each row execute function public.enforce_allowed_signup();

-- Políticas RLS: cada usuario solo ve sus filas y solo mientras su correo
-- siga en la lista blanca.
drop policy if exists "Usuarios gestionan sus ingredientes" on public.ingredients;
create policy "Usuarios gestionan sus ingredientes"
  on public.ingredients for all to authenticated
  using (
    (select auth.uid()) = user_id
    and (select public.is_email_allowed(auth.jwt() ->> 'email'))
  )
  with check (
    (select auth.uid()) = user_id
    and (select public.is_email_allowed(auth.jwt() ->> 'email'))
  );

drop policy if exists "Usuarios gestionan sus recetas" on public.recipes;
create policy "Usuarios gestionan sus recetas"
  on public.recipes for all to authenticated
  using (
    (select auth.uid()) = user_id
    and (select public.is_email_allowed(auth.jwt() ->> 'email'))
  )
  with check (
    (select auth.uid()) = user_id
    and (select public.is_email_allowed(auth.jwt() ->> 'email'))
  );

drop policy if exists "Usuarios gestionan sus compras" on public.purchases;
create policy "Usuarios gestionan sus compras"
  on public.purchases for all to authenticated
  using (
    (select auth.uid()) = user_id
    and (select public.is_email_allowed(auth.jwt() ->> 'email'))
  )
  with check (
    (select auth.uid()) = user_id
    and (select public.is_email_allowed(auth.jwt() ->> 'email'))
  );

drop policy if exists "Usuarios gestionan sus preparaciones" on public.productions;
create policy "Usuarios gestionan sus preparaciones"
  on public.productions for all to authenticated
  using (
    (select auth.uid()) = user_id
    and (select public.is_email_allowed(auth.jwt() ->> 'email'))
  )
  with check (
    (select auth.uid()) = user_id
    and (select public.is_email_allowed(auth.jwt() ->> 'email'))
  );
