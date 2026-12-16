import assert from 'node:assert/strict';
import test from 'node:test';
import { hasMinimumNewPasswordLength, MIN_NEW_PASSWORD_LENGTH } from '../src/utils/passwordPolicy.ts';

test('new password policy rejects seven characters and accepts exactly eight without trimming', () => {
  assert.equal(MIN_NEW_PASSWORD_LENGTH, 8);
  assert.equal(hasMinimumNewPasswordLength(''), false);
  assert.equal(hasMinimumNewPasswordLength('q2w3e4!'), false);
  assert.equal(hasMinimumNewPasswordLength('q2w3e4!R'), true);
  assert.equal(hasMinimumNewPasswordLength(' q2w3e4 '), true);
});

test('surrogate pairs count as single Unicode characters', () => {
  assert.equal(hasMinimumNewPasswordLength('🔑'.repeat(7)), false);
  assert.equal(hasMinimumNewPasswordLength('🔑'.repeat(8)), true);
});
