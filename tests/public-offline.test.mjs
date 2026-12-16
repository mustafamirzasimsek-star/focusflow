import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { preparePublicOffline } from '../scripts/prepare-public-offline.mjs';

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'butino-public-offline-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const html = '<body><script src="/focusflow/_expo/static/chunk.js"></script></body>';
  for (const path of ['pomodoro', 'countdown', 'profile', '_expo/static', 'assets']) {
    await mkdir(join(dir, path), { recursive: true });
  }
  for (const path of ['index.html', 'pomodoro/index.html', 'countdown/index.html', 'profile/index.html']) {
    await writeFile(join(dir, path), html);
  }
  await writeFile(join(dir, '_expo/static/chunk.js'), 'console.log("static")');
  await writeFile(join(dir, 'assets/private.json'), 'never cached');
  return dir;
}

function run(worker, origin, root, overrides = {}) {
  const handlers = {};
  vm.runInNewContext(worker, { URL, self: {
    location: { href: origin + root + 'butino-sw.js', origin },
    registration: { scope: origin + root },
    addEventListener: (event, callback) => { handlers[event] = callback; },
  }, fetch: async () => null, caches: { open: async () => ({ match: async () => null }) }, ...overrides });
  return handlers;
}

test('offline is omitted by default; generated worker rejects a private origin and wrong scope', async (t) => {
  const dir = await fixture(t);
  await assert.rejects(preparePublicOffline(dir), /Explicit offline target/);
  await assert.rejects(readFile(join(dir, 'butino-sw.js')), { code: 'ENOENT' });
  await preparePublicOffline(dir, 'github-pages');
  const worker = await readFile(join(dir, 'butino-sw.js'), 'utf8');
  assert.deepEqual(run(worker, 'https://private.site', '/focusflow/'), {});
  assert.deepEqual(run(worker, 'http://localhost:1234', '/focusflow/'), {});
  assert.deepEqual(run(worker, 'https://mustafamirzasimsek.github.io', '/'), {});
  const handlers = run(worker, 'https://mustafamirzasimsek.github.io', '/focusflow/');
  assert.equal(typeof handlers.fetch, 'function');
});

test('worker handles exact public shell and assets only, ignoring auth/query/API/private requests', async (t) => {
  const dir = await fixture(t);
  await preparePublicOffline(dir, 'local');
  const origin = 'http://127.0.0.1:1234';
  const workers = run(await readFile(join(dir, 'butino-sw.js'), 'utf8'), origin, '/focusflow/');
  const engaged = (path, mode = 'navigate', opt = {}) => {
    let intercepted = false;
    workers.fetch({
      request: { method: 'GET', mode, headers: new Headers(), url: new URL(path, origin).href, ...opt },
      respondWith: () => { intercepted = true; },
    });
    return intercepted;
  };
  assert.equal(engaged('/focusflow/'), true);
  assert.equal(engaged('/focusflow/profile'), true);
  assert.equal(engaged('/focusflow/_expo/static/chunk.js', 'cors'), true);
  assert.equal(engaged('/focusflow/_expo/static/chunk.js'), false);
  assert.equal(engaged('/focusflow/?code=test'), false);
  assert.equal(engaged('/focusflow/#access_token=test'), false);
  assert.equal(engaged('/focusflow/', 'navigate', { headers: new Headers({ Authorization: 'test' }) }), false);
  assert.equal(engaged('/focusflow/', 'navigate', { method: 'POST' }), false);
  assert.equal(engaged('/focusflow/api/records', 'cors'), false);
  assert.equal(engaged('https://auth.test/rest/v1/todos', 'cors'), false);
  assert.equal(engaged('/focusflow/assets/private.json', 'cors'), false);
});

async function lifecycle(t, replacePath = '') {
  const dir = await fixture(t);
  await preparePublicOffline(dir, 'local');
  const origin = 'http://127.0.0.1:1234';
  const older = 'butino-public-offline:local:/focusflow:older';
  const unrelated = 'unrelated-preview-cache';
  const namespaces = new Map([[older, new Map()], [unrelated, new Map()]]);
  const requests = [];
  const storage = {
    async keys() { return [...namespaces.keys()]; },
    async delete(name) { return namespaces.delete(name); },
    async open(name) {
      if (!namespaces.has(name)) namespaces.set(name, new Map());
      const ns = namespaces.get(name);
      return { async put(key, value) { ns.set(key, value); }, async match(key) { return ns.get(key); } };
    },
  };
  const fetch = async (input, options) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (!options) throw new Error('Example application server unavailable');
    requests.push([url.pathname, options.credentials, options.redirect]);
    const suffix = url.pathname.slice('/focusflow/'.length);
    const file = suffix === '' || suffix.endsWith('/') ? suffix + 'index.html' : suffix;
    const body = file === replacePath ? 'unexpected artifact' : await readFile(join(dir, file));
    return new Response(body);
  };
  const source = await readFile(join(dir, 'butino-sw.js'), 'utf8');
  const handlers = run(source, origin, '/focusflow/', { crypto: webcrypto, caches: storage, fetch });
  const wait = (type) => {
    let promise;
    handlers[type]({ waitUntil(result) { promise = result; } });
    return promise;
  };
  return { handlers, namespaces, older, unrelated, requests, origin, wait, dir };
}

test('install uses anonymous hash-verified files; a new offline visit gets the exact expected page', async (t) => {
  const state = await lifecycle(t);
  await state.wait('install');
  assert.equal(state.namespaces.size, 3);
  assert(state.requests.length >= 5);
  assert(state.requests.every(([, credentials, redirect]) => credentials === 'omit' && redirect === 'error'));
  let result;
  state.handlers.fetch({
    request: { url: state.origin + '/focusflow/profile/', method: 'GET', mode: 'navigate', headers: new Headers() },
    respondWith(response) { result = response; },
  });
  assert(result);
  const page = await (await result).text();
  assert.equal(page, await readFile(join(state.dir, 'profile/index.html'), 'utf8'));
});

test('failed new offline installation leaves the existing version and unrelated cache intact', async (t) => {
  const state = await lifecycle(t, '_expo/static/chunk.js');
  await assert.rejects(state.wait('install'), /does not match the public build/);
  assert.deepEqual([...state.namespaces.keys()].sort(), [state.older, state.unrelated].sort());
});
