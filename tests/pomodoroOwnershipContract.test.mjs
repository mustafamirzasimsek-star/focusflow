import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const schema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261217190000_enforce_pomodoro_todo_owner.sql', import.meta.url), 'utf8');

test('new and upgraded databases constrain Pomodoro task references to the same owner', () => {
  for (const sql of [schema, migration]) {
    assert.match(sql, /todos_user_id_id_key unique \(user_id, id\)/i);
    assert.match(sql, /pomodoro_sessions_owned_todo_fkey\s+foreign key \(user_id, todo_id\) references public\.todos \(user_id, id\)\s+on delete set null \(todo_id\)/i);
  }
  assert.match(migration, /validate constraint pomodoro_sessions_owned_todo_fkey;\s*alter table public\.pomodoro_sessions\s+drop constraint if exists pomodoro_sessions_todo_id_fkey;/i);
});

test('ownership migration aborts on pre-existing inconsistency without rewriting rows', () => {
  assert.match(migration, /begin;[\s\S]+lock table public\.todos, public\.pomodoro_sessions[\s\S]+t\.id = s\.todo_id and t\.user_id = s\.user_id[\s\S]+raise exception[\s\S]+commit;/i);
  assert.doesNotMatch(migration, /\b(?:delete from|update public\.|truncate)\b/i);
});
