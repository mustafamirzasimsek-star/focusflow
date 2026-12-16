import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeMotionMode, shouldReduceMotion } from '../src/types/todo.ts';

test('new and older installations get smooth motion by default', () => {
  for (const value of [undefined, null, false, 'invalid', 'smooth']) {
    assert.equal(normalizeMotionMode(value), 'smooth');
    assert.equal(shouldReduceMotion(normalizeMotionMode(value), true), false);
  }
});

test('follow system respects both states of the OS preference', () => {
  assert.equal(normalizeMotionMode('system'), 'system');
  assert.equal(shouldReduceMotion('system', true), true);
  assert.equal(shouldReduceMotion('system', false), false);
});
