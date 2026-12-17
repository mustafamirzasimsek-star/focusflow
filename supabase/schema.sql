-- =============================================================================
-- Butino — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- =============================================================================
-- Run this script once in your Supabase Dashboard -> SQL Editor to provision
-- the tables, constraints, indexes, sign-up profile trigger, and RLS policies.
-- =============================================================================

-- 1. Profiles -----------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  display_name text,
  avatar_preset text not null default 'crystal',
  bio text,
  daily_goal_sessions integer not null default 4,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_avatar_preset_check
    check (avatar_preset in ('crystal', 'memory_card', 'hourglass', 'shield')),
  constraint profiles_daily_goal_sessions_check
    check (daily_goal_sessions >= 1 and daily_goal_sessions <= 24),
  constraint profiles_username_length
    check (username is null or char_length(btrim(username)) >= 3)
);

-- 2. Todos --------------------------------------------------------------------
create table if not exists public.todos (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  note text,
  category text not null default 'genel',
  priority text not null default 'orta',
  completed boolean not null default false,
  pomodoro_count integer not null default 0,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint todos_user_id_id_key unique (user_id, id),
  constraint todos_title_check check (char_length(btrim(title)) > 0),
  constraint todos_category_check check (category in ('genel', 'is', 'kisisel', 'acil')),
  constraint todos_priority_check check (priority in ('dusuk', 'orta', 'yuksek')),
  constraint todos_pomodoro_count_check check (pomodoro_count >= 0)
);

create index if not exists todos_user_id_idx on public.todos (user_id);

-- 3. Pomodoro Sessions --------------------------------------------------------
create table if not exists public.pomodoro_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  todo_id uuid,
  duration_minutes integer not null,
  preset_id text not null default 'klasik',
  date_key text not null,
  completed_at timestamptz not null default now(),
  constraint pomodoro_sessions_owned_todo_fkey
    foreign key (user_id, todo_id) references public.todos (user_id, id) on delete set null (todo_id),
  constraint pomodoro_sessions_duration_minutes_check check (duration_minutes > 0)
);

create index if not exists pomodoro_sessions_user_id_idx on public.pomodoro_sessions (user_id);
create index if not exists pomodoro_sessions_todo_id_idx on public.pomodoro_sessions (todo_id);
create index if not exists pomodoro_sessions_user_date_idx on public.pomodoro_sessions (user_id, date_key);

-- 4. Auto-provision Profile on Sign-Up ----------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5. Row Level Security (RLS) -------------------------------------------------
alter table public.profiles enable row level security;
alter table public.todos enable row level security;
alter table public.pomodoro_sessions enable row level security;

-- Profiles policies
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Todos policies
drop policy if exists todos_select_own on public.todos;
create policy todos_select_own on public.todos
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists todos_insert_own on public.todos;
create policy todos_insert_own on public.todos
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists todos_update_own on public.todos;
create policy todos_update_own on public.todos
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists todos_delete_own on public.todos;
create policy todos_delete_own on public.todos
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Pomodoro sessions policies
drop policy if exists pomodoro_sessions_select_own on public.pomodoro_sessions;
create policy pomodoro_sessions_select_own on public.pomodoro_sessions
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists pomodoro_sessions_insert_own on public.pomodoro_sessions;
create policy pomodoro_sessions_insert_own on public.pomodoro_sessions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists pomodoro_sessions_delete_own on public.pomodoro_sessions;
create policy pomodoro_sessions_delete_own on public.pomodoro_sessions
  for delete to authenticated
  using ((select auth.uid()) = user_id);


-- 6. Least-privilege API grants --------------------------------------------------
revoke all privileges on table public.profiles, public.todos, public.pomodoro_sessions
  from public, anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.todos to authenticated;
grant select, insert, delete on table public.pomodoro_sessions to authenticated;

-- The trigger runs internally; API callers cannot run its definer function.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 7. In-app account deletion ------------------------------------------------------
-- Lets a signed-in user delete only their own account. Deleting the auth.users
-- row cascades to profiles, todos and pomodoro_sessions (on delete cascade) and
-- to the user's auth sessions. Data kept on the device is not touched.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  delete from auth.users where id = caller;
end;
$$;

revoke execute on function public.delete_own_account() from public, anon, authenticated;
grant execute on function public.delete_own_account() to authenticated;

-- 8. Supabase's optional rls_auto_enable() event-trigger helper must not be callable over the API.
--    Event triggers still fire without EXECUTE, so this only closes the /rpc endpoint.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
