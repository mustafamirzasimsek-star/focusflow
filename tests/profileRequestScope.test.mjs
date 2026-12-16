import assert from 'node:assert/strict';
import test from 'node:test';
import { createProfileRequestScope } from '../src/utils/profileRequestScope.ts';

test('profile responses do not cross account switches or reenter on returning to a prior account', () => {
  const gate = createProfileRequestScope();
  gate.setOwner('a');
  const readA = gate.begin('a', true);
  const writeA = gate.begin('a', false);
  gate.setOwner('b');
  assert.equal(gate.begin('a', true), null);
  const readB = gate.begin('b', true);
  gate.setOwner('a');
  assert.equal(readA(), false);
  assert.equal(writeA(), false);
  assert.equal(readB(), false);
  assert.equal(gate.begin('a', true)(), true);
});

test('latest read wins; successful edits invalidate older reads; logout and disposal invalidate everything', () => {
  const gate = createProfileRequestScope();
  gate.setOwner('a');
  const read = gate.begin('a', true);
  const latest = gate.begin('a', true);
  assert.equal(read(), false);
  assert.equal(latest(), true);
  gate.invalidateReads();
  assert.equal(latest(), false);
  const save = gate.begin('a', false);
  gate.setOwner(null);
  assert.equal(save(), false);
  gate.setOwner('b');
  const pending = gate.begin('b', true);
  gate.dispose();
  assert.equal(pending(), false);
});
