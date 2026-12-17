import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import test from 'node:test';

const inspect = 'console.log(JSON.stringify(require("./app.config.js")({config:{name:"Butino"}})));';
const run = (env) => execFileSync(process.execPath, ['-e', inspect], { env });

test('Expo config supports guest builds and public-only account builds', () => {
  assert.equal(JSON.parse(run({})).name, 'Butino');
  assert.equal(JSON.parse(run({
    GITHUB_PAGES: 'true',
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture',
  })).experiments.baseUrl, '/focusflow');
});

test('Expo fails the build without printing a non-publishable credential', () => {
  const notPublic = 'not-a-publishable-fixture';
  const result = spawnSync(process.execPath, ['-e', inspect], {
    env: { EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: notPublic },
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /must contain a Supabase publishable key/);
  assert.ok(!result.stderr.includes(notPublic));
});
