import assert from 'node:assert/strict';
import test from 'node:test';
import { createUltraMotionBudget } from '../src/theme/ultraMotionBudget.ts';

function fixture() {
  let t = 0, nextId = 0, scheduled = 0, canceled = 0;
  const pending = new Map(), states = [];
  const budget = createUltraMotionBudget(() => t, (fn, delay) => {
    pending.set(++nextId, { fn, when: t + delay });
    scheduled++;
    return nextId;
  }, id => { if (pending.delete(id)) canceled++; }, busy => states.push([t, busy]));
  function advance(end) {
    for (;;) {
      const next = [...pending].sort((a, b) => a[1].when - b[1].when)[0];
      if (!next || next[1].when > end) break;
      t = next[1].when;
      pending.delete(next[0]);
      next[1].fn();
    }
    t = end;
  }
  return { budget, advance, pending, states, metrics: () => ({ scheduled, canceled }) };
}

test('120 scroll events keep the same settling deadline with far fewer timers and two DOM state changes', () => {
  const f = fixture();
  for (let i = 0; i < 120; ++i) { f.advance(i * 8); f.budget.extend(145); }
  assert.equal(f.pending.size, 1);
  f.advance(119 * 8 + 144);
  assert.deepEqual(f.states, [[0, true]]);
  f.advance(119 * 8 + 145);
  assert.deepEqual(f.states, [[0, true], [1097, false]]);
  assert.ok(f.metrics().scheduled <= 8);
  assert.equal(f.metrics().canceled, 0);
});
test('short scroll window after a dock action shortens the deadline; hiding tab cancels the timer', () => {
  const f = fixture();
  f.budget.extend(440);
  f.advance(50);
  f.budget.extend(145);
  f.advance(195);
  assert.deepEqual(f.states, [[0, true], [195, false]]);
  f.budget.extend(440);
  f.advance(210);
  f.budget.reset();
  f.advance(900);
  assert.deepEqual(f.states, [[0, true], [195, false], [195, true], [210, false]]);
  assert.equal(f.pending.size, 0);
});
