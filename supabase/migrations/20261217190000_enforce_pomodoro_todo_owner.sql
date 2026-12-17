-- Add owner-scoped task references without changing any user records.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

-- Use the same lock order throughout the migration. Pause writers while checking
-- for historical inconsistencies, so none can appear during the change.
lock table public.todos, public.pomodoro_sessions in share row exclusive mode;

do $migration$
begin
  if exists (
    select 1
    from public.pomodoro_sessions as s
    left join public.todos as t on t.id = s.todo_id and t.user_id = s.user_id
    where s.todo_id is not null and t.id is null
  ) then
    raise exception 'Existing Pomodoro task ownership is inconsistent. No migration changes applied.';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.todos'::regclass and conname = 'todos_user_id_id_key'
  ) then
    alter table public.todos
      add constraint todos_user_id_id_key unique (user_id, id);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.pomodoro_sessions'::regclass
      and conname = 'pomodoro_sessions_owned_todo_fkey'
  ) then
    alter table public.pomodoro_sessions
      add constraint pomodoro_sessions_owned_todo_fkey
      foreign key (user_id, todo_id) references public.todos (user_id, id)
      on delete set null (todo_id);
  end if;
end;
$migration$;

alter table public.pomodoro_sessions
  validate constraint pomodoro_sessions_owned_todo_fkey;
alter table public.pomodoro_sessions
  drop constraint if exists pomodoro_sessions_todo_id_fkey;
commit;
