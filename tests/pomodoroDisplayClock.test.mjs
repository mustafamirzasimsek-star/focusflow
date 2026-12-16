import assert from 'node:assert/strict';
import test from 'node:test';
import { createPomodoroDisplayClock } from '../src/utils/pomodoroDisplayClock.ts';

test('clock subscribers are notified only for changed displayed seconds', () => {
  const clock = createPomodoroDisplayClock(1500);
  const updates = [];
  clock.subscribe(() => updates.push(clock.getSnapshot()));
  clock.publish(1500);
  clock.publish(1499);
  clock.publish(1499);
  clock.publish(1498);
  assert.deepEqual(updates, [1499, 1498]);
});

test('a hidden visual can unsubscribe and read the current time when it returns', () => {
  const clock = createPomodoroDisplayClock(1500);
  const dock = [], focus = [];
  clock.subscribe(() => dock.push(clock.getSnapshot()));
  const unsubscribe = clock.subscribe(() => focus.push(clock.getSnapshot()));
  clock.publish(1499);
  unsubscribe();
  clock.publish(1498);
  clock.publish(1497);
  assert.deepEqual(focus, [1499]);
  assert.deepEqual(dock, [1499, 1498, 1497]);
  assert.equal(clock.getSnapshot(), 1497);
});
