// Optional integration QA; needs a locally installed PGlite, never a database URL or secret.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const from = process.argv[2];
if (!from) throw new Error('Pass a directory where @electric-sql/pglite is installed.');
const local = createRequire(resolve(from, 'package.json'));
const { PGlite } = await import(pathToFileURL(local.resolve('@electric-sql/pglite')));
const db = new PGlite();
const owners = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'];
const setIdentity = (id) => db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated;
  `);
  await db.exec(await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
  for (const [i, id] of owners.entries()) {
    await db.query('insert into auth.users(id,raw_user_meta_data) values ($1,$2::jsonb)', [
      id, JSON.stringify({ display_name: `Fixture ${i}` }),
    ]);
  }
  await db.exec('set role authenticated');
  for (const id of owners) {
    await setIdentity(id);
    await db.query("insert into public.todos(id,user_id,title) values ($1,$1,'Local fixture task')", [id]);
    await db.query("insert into public.pomodoro_sessions(id,user_id,duration_minutes,date_key) values ($1,$1,25,'2026-01-01')", [id]);
  }
  for (const [i, id] of owners.entries()) {
    await setIdentity(id);
    assert.deepEqual((await db.query('select id,display_name from public.profiles')).rows, [{ id, display_name: `Fixture ${i}` }]);
    assert.deepEqual((await db.query('select user_id from public.todos')).rows, [{ user_id: id }]);
    assert.deepEqual((await db.query('select user_id from public.pomodoro_sessions')).rows, [{ user_id: id }]);
  }
  for (const id of owners) {
    await setIdentity(id);
    assert.deepEqual((await db.query("update public.todos set title='Updated' where id=$1 returning id", [id])).rows, [{ id }]);
    assert.deepEqual((await db.query('delete from public.pomodoro_sessions where id=$1 returning id', [id])).rows, [{ id }]);
  }
  for (const id of owners) {
    await setIdentity(id);
    await db.query("insert into public.pomodoro_sessions(id,user_id,duration_minutes,date_key) values ($1,$1,25,'2026-01-02')", [id]);
  }
  await db.exec('reset role; set role anon');
  for (const table of ['profiles','todos','pomodoro_sessions']) {
    await assert.rejects(db.query(`select * from public.${table}`), { code: '42501' });
  }
  await assert.rejects(db.query('select public.delete_own_account()'), { code: '42501' });
  await db.exec('reset role; set role authenticated');
  await setIdentity('');
  await assert.rejects(db.query('select public.delete_own_account()'), { code: '42501' });
  await setIdentity(owners[0]);
  await db.query('select public.delete_own_account()');
  await db.exec('reset role');
  const remaining = async (table) => (await db.query(`select count(*)::int as n from ${table}`)).rows[0].n;
  assert.deepEqual((await db.query('select id from auth.users')).rows, [{ id: owners[1] }]);
  assert.deepEqual((await db.query('select id from public.profiles')).rows, [{ id: owners[1] }]);
  assert.deepEqual((await db.query('select user_id from public.todos')).rows, [{ user_id: owners[1] }]);
  assert.equal(await remaining('public.pomodoro_sessions'), 1);
  assert.deepEqual((await db.query('select user_id from public.pomodoro_sessions')).rows, [{ user_id: owners[1] }]);
  console.log('PASS: own-account deletion deletes its user and linked data, spares another account, and denies anonymous or missing identities.');
} finally {
  await db.close();
}
