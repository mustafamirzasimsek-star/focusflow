import assert from 'node:assert/strict';
import test from 'node:test';
import { createWebAuthStorage, WEB_PKCE_TTL_MS } from '../src/lib/webAuthStorage.ts';

function mockStorage(initial = []) {
  const data = new Map(initial);
  return {
    data, get length() { return data.size; },
    key: (at) => [...data.keys()][at] ?? null,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}
const legacyKey = 'sb-test-auth-token';
const dummySession = '{"access_token":"test-only","refresh_token":"test-only"}';
const dummyVerifier = JSON.stringify('a'.repeat(64) + '/recovery');
const verifierKey = (client) => client.storageKey + '-code-verifier';

test('tab auth removes only legacy auth data, not device data or other apps', () => {
  const localStorage = mockStorage([
    [legacyKey, dummySession], [legacyKey + '-user', 'legacy-user'],
    [legacyKey + '-code-verifier', dummyVerifier],
    [legacyKey + '-flows-code-verifier', 'legacy-index'],
    [legacyKey + '-flow-01234567-code-verifier', dummyVerifier],
    ['sb-other-auth-token', 'other-app-session'], ['butino:tasks', 'device-only'],
  ]);
  const tab = createWebAuthStorage({ localStorage, sessionStorage: mockStorage() }, legacyKey, 'first-doc');
  assert.deepEqual([...localStorage.data.keys()], ['sb-other-auth-token', 'butino:tasks']);
  assert.equal(tab.storage.getItem(tab.storageKey), null);
});

test('reload keeps a tab session but each document uses its own SDK broadcast channel', () => {
  const localStorage = mockStorage();
  const firstTab = { localStorage, sessionStorage: mockStorage() };
  const first = createWebAuthStorage(firstTab, legacyKey, 'first-doc');
  first.storage.setItem(first.storageKey, dummySession);
  const reloaded = createWebAuthStorage(firstTab, legacyKey, 'later-doc');
  const second = createWebAuthStorage({ localStorage, sessionStorage: mockStorage() }, legacyKey, 'second-tab-doc');
  assert.notEqual(first.storageKey, reloaded.storageKey);
  assert.notEqual(first.storageKey, second.storageKey);
  assert.equal(reloaded.storage.getItem(reloaded.storageKey), dummySession);
  assert.equal(second.storage.getItem(second.storageKey), null);
  assert.equal(localStorage.length, 0);
  reloaded.storage.removeItem(reloaded.storageKey);
  assert.equal(firstTab.sessionStorage.length, 0);
});

test('recovery verifier alone is shared, consumed on callback and expires', () => {
  const localStorage = mockStorage();
  let time = 10_000;
  const start = createWebAuthStorage({ localStorage, sessionStorage: mockStorage() }, legacyKey, 'start', () => time);
  const callback = createWebAuthStorage({ localStorage, sessionStorage: mockStorage() }, legacyKey, 'callback', () => time);
  start.storage.setItem(verifierKey(start), dummySession); // never allow token writes through the shared slot
  assert.equal(localStorage.length, 0);
  start.storage.setItem(verifierKey(start), dummyVerifier);
  assert.equal(callback.storage.getItem(verifierKey(callback)), dummyVerifier);
  callback.storage.removeItem(verifierKey(callback));
  assert.equal(start.storage.getItem(verifierKey(start)), null);
  assert.equal(localStorage.length, 0);
  start.storage.setItem(verifierKey(start), dummyVerifier);
  time += WEB_PKCE_TTL_MS;
  assert.equal(callback.storage.getItem(verifierKey(callback)), null);
  assert.equal(localStorage.length, 0);
});

test('blocked browser storage keeps session and verifier in memory only', () => {
  const blocked = { get localStorage() { throw Error('blocked'); }, get sessionStorage() { throw Error('blocked'); } };
  const first = createWebAuthStorage(blocked, legacyKey, 'first');
  first.storage.setItem(first.storageKey, dummySession);
  first.storage.setItem(verifierKey(first), dummyVerifier);
  assert.equal(first.storage.getItem(first.storageKey), dummySession);
  assert.equal(first.storage.getItem(verifierKey(first)), dummyVerifier);
  const fresh = createWebAuthStorage(blocked, legacyKey, 'fresh');
  assert.equal(fresh.storage.getItem(fresh.storageKey), null);
  assert.equal(fresh.storage.getItem(verifierKey(fresh)), null);
});
