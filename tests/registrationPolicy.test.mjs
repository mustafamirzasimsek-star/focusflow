import assert from 'node:assert/strict';
import test from 'node:test';

test('new account registration is closed by default and opens only on explicit opt-in', async () => {
  const key = 'EXPO_PUBLIC_BUTINO_SIGNUPS_ENABLED';
  const prior = process.env[key];
  try {
    delete process.env[key];
    const paused = await import('../src/utils/registrationPolicy.ts?default');
    assert.equal(paused.NEW_ACCOUNT_REGISTRATION_ENABLED, false);
    assert.match(paused.REGISTRATION_PAUSED_TITLE.tr, /şu anda kapalı/);
    assert.match(paused.REGISTRATION_PAUSED_DETAIL.en, /guest/);
    process.env[key] = 'false';
    const closed = await import('../src/utils/registrationPolicy.ts?off');
    assert.equal(closed.NEW_ACCOUNT_REGISTRATION_ENABLED, false);
    process.env[key] = 'true';
    const open = await import('../src/utils/registrationPolicy.ts?on');
    assert.equal(open.NEW_ACCOUNT_REGISTRATION_ENABLED, true);
  } finally {
    if (prior === undefined) delete process.env[key];
    else process.env[key] = prior;
  }
});
