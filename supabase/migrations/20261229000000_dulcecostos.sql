-- DulceCostos · Sweet Factory
-- Tablas para sincronizar ingredientes, recetas, compras y preparaciones
-- por usuario. Cada fila guarda el objeto completo en `data` (jsonb) y su
-- posición en la lista en `sort_order`. La seguridad se aplica con RLS:
-- cada usuario autenticado solo puede leer y escribir sus propias filas.

create table if not exists public.ingredients (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  sort_order integer not null default 0,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  constraint ingredients_data_object check (jsonb_typeof(data) = 'object'),
  constraint ingredients_data_id check (data ->> 'id' = id)
);

create table if not exists public.recipes (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  sort_order integer not null default 0,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  constraint recipes_data_object check (jsonb_typeof(data) = 'object'),
  constraint recipes_data_id check (data ->> 'id' = id)
);

create table if not exists public.purchases (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  sort_order integer not null default 0,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  constraint purchases_data_object check (jsonb_typeof(data) = 'object'),
  constraint purchases_data_id check (data ->> 'id' = id)
);

create table if not exists public.productions (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  sort_order integer not null default 0,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  constraint productions_data_object check (jsonb_typeof(data) = 'object'),
  constraint productions_data_id check (data ->> 'id' = id)
);

alter table public.ingredients enable row level security;
alter table public.recipes enable row level security;
alter table public.purchases enable row level security;
alter table public.productions enable row level security;

drop policy if exists "Usuarios gestionan sus ingredientes" on public.ingredients;
create policy "Usuarios gestionan sus ingredientes"
  on public.ingredients for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Usuarios gestionan sus recetas" on public.recipes;
create policy "Usuarios gestionan sus recetas"
  on public.recipes for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Usuarios gestionan sus compras" on public.purchases;
create policy "Usuarios gestionan sus compras"
  on public.purchases for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Usuarios gestionan sus preparaciones" on public.productions;
create policy "Usuarios gestionan sus preparaciones"
  on public.productions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.ingredients, public.recipes, public.purchases, public.productions from anon;
grant select, insert, update, delete
  on public.ingredients, public.recipes, public.purchases, public.productions
  to authenticated;
