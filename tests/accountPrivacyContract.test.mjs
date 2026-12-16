import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

test('local app-data sync stays disabled until a consent design exists', () => {
  const provider = read('src/context/AppDataContext.tsx');
  assert.match(provider, /export const appDataSyncEnabled: boolean = false;/);
  assert.match(provider, /const syncNow: \(\) => Promise<void> = \(\) => Promise\.resolve\(\);/);
  const runtime = new URL('src/', root);
  for (const path of readdirSync(runtime, { recursive: true })) {
    if (!/\.tsx?$/.test(path) || path === 'storage/cloudSync.ts') continue;
    const source = readFileSync(new URL(path, runtime), 'utf8');
    assert.doesNotMatch(source, /(?:import|export)[^;]*?['"][^'"]*cloudSync['"]/s, path);
    assert.doesNotMatch(source, /\.from\(\s*['"](?:todos|pomodoro_sessions)['"]\s*\)/, path);
  }
});

test('guest configuration does not create an auth client when credentials are absent', () => {
  const source = read('src/lib/supabase.ts');
  assert.match(source, /EXPO_PUBLIC_BUTINO_EMAIL_AUTH === 'true'/);
  assert.match(source, /supabasePublishableKey\.startsWith\('sb_publishable_'\)/);
  assert.match(source, /const isSupabaseConfigured = wantsFirstPartyEmail\s*\? emailWebAccounts\s*:\s*supabaseUrl\.length > 0 && supabasePublishableKey\.length > 0/);
  assert.match(source, /const supabase: SupabaseClient \| null = isSupabaseConfigured\s*\? createClient[\s\S]*?\)\s*:\s*null;/);
});

test('tracked SQL scopes authenticated account rows and writes to their owner', () => {
  const sql = read('supabase/schema.sql').toLowerCase();
  const policies = [...sql.matchAll(/create policy (\w+) on public\.(\w+)\s+(.*?);/gs)];
  for (const [table, owner, commands] of [
    ['profiles', 'id', ['select', 'insert', 'update']],
    ['todos', 'user_id', ['select', 'insert', 'update', 'delete']],
    ['pomodoro_sessions', 'user_id', ['select', 'insert', 'delete']],
  ]) {
    assert.ok(sql.includes(`alter table public.${table} enable row level security;`));
    const tablePolicies = policies.filter(([, , target]) => target === table);
    assert.equal(tablePolicies.length, commands.length, table);
    for (const command of commands) {
      const [, , , policy] = tablePolicies.find(([, , , statement]) => statement.startsWith(`for ${command} to authenticated`)) ?? [];
      assert.ok(policy, `${table}:${command}`);
      const guard = `((select auth.uid()) = ${owner})`;
      if (command !== 'insert') assert.ok(policy.includes(`using ${guard}`), policy);
      if (command !== 'select' && command !== 'delete') assert.ok(policy.includes(`with check ${guard}`), policy);
    }
  }
});
