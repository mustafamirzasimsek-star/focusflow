import test from 'node:test';
import assert from 'node:assert/strict';
import { MASCOT_OPTIONS, parseMascotId, needsFirstMascot } from '../src/components/onboarding/mascotChoices.ts';

test('Mascot choice includes the original and exactly four localized characters', () => {
  assert.equal(MASCOT_OPTIONS[0].id, 'buti');
  assert.equal(new Set(MASCOT_OPTIONS.map(option => option.id)).size, 4);
  for (const option of MASCOT_OPTIONS) {
    assert.equal(parseMascotId(option.id), option.id);
    assert.notEqual(option.description.tr, option.description.en);
  }
  for (const invalid of ['rose', '', null, undefined, 0, {}, '"buti"']) {
    assert.equal(parseMascotId(invalid), null);
  }
});

test('Selection precedes onboarding on a fresh start but never blocks returning users', () => {
  assert.equal(needsFirstMascot(false, null), true);
  for (const option of MASCOT_OPTIONS) assert.equal(needsFirstMascot(false, option.id), false);
  assert.equal(needsFirstMascot(true, null), false);
  assert.equal(needsFirstMascot(true, 'orbit'), false);
});
