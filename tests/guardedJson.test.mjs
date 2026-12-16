import assert from 'node:assert/strict';
import test from 'node:test';
import { CORRUPT_BACKUP_SUFFIX, createGuardedJsonStore } from '../src/storage/guardedJson.ts';

function memoryStore(initial = {}) {
  const data = { ...initial };
  const failures = { get: false, set: false };
  return {
    data, failures,
    async getItem(key) { if (failures.get) throw new Error('read'); return data[key] ?? null; },
    async setItem(key, value) { if (failures.set) throw new Error('write'); data[key] = value; },
  };
}

const KEY = 'history';

test('a failed read blocks writes so stored focus history is not replaced by an empty map', async () => {
  const store = memoryStore({ [KEY]: '{"2026-12-15":{"minutes":50,"sessions":2}}' });
  const guarded = createGuardedJsonStore(store);
  store.failures.get = true;
  assert.deepEqual(await guarded.read(KEY), { status: 'unreadable' });
  store.failures.get = false;
  assert.equal(await guarded.write(KEY, { '2026-12-16': { minutes: 25, sessions: 1 } }), false);
  assert.equal(store.data[KEY], '{"2026-12-15":{"minutes":50,"sessions":2}}');

  assert.equal((await guarded.read(KEY)).status, 'ok');
  assert.equal(await guarded.write(KEY, {}), true);
});

test('unparseable data is backed up before the key may be rewritten', async () => {
  const store = memoryStore({ [KEY]: '{broken' });
  const guarded = createGuardedJsonStore(store);
  assert.deepEqual(await guarded.read(KEY), { status: 'empty' });
  assert.equal(store.data[KEY + CORRUPT_BACKUP_SUFFIX], '{broken');
  assert.equal(await guarded.write(KEY, { ok: 1 }), true);
});

test('if the backup itself fails, the corrupt original stays untouched', async () => {
  const store = memoryStore({ [KEY]: '{broken' });
  const guarded = createGuardedJsonStore(store);
  store.failures.set = true;
  await guarded.read(KEY);
  store.failures.set = false;
  assert.equal(await guarded.write(KEY, { ok: 1 }), false);
  assert.equal(store.data[KEY], '{broken');
});

test('missing data reads as empty and can be written', async () => {
  const store = memoryStore();
  const guarded = createGuardedJsonStore(store);
  assert.deepEqual(await guarded.read(KEY), { status: 'empty' });
  assert.equal(await guarded.write(KEY, [1]), true);
  assert.equal(store.data[KEY], '[1]');
});
