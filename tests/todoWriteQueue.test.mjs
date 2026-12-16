import test from 'node:test';
import assert from 'node:assert/strict';
import { createTodoWriteQueue, restoreMissingById } from '../src/utils/todoWriteQueue.ts';

test('serializes durable writes and subsequent edits do not use a failed draft', async () => {
  const calls = [];
  const queue = createTodoWriteQueue(async (next) => {
    calls.push(next);
    if (next.includes('bad')) throw new Error('unavailable');
  }, ['old']);
  const broken = queue.commit((state) => [...state, 'bad']);
  const repaired = queue.commit((state) => [...state, 'new']);
  await assert.rejects(broken, /unavailable/);
  assert.deepEqual((await repaired).next, ['old', 'new']);
  assert.deepEqual(calls, [['old', 'bad'], ['old', 'new']]);
});

test('does not write an unchanged snapshot or advance another update before storage confirms', async () => {
  let release;
  let started = 0;
  const queue = createTodoWriteQueue(async () => {
    if (++started === 1) await new Promise((resolve) => { release = resolve; });
  }, ['old']);
  await queue.commit((state) => state);
  const a = queue.commit((state) => [...state, 'first']);
  const b = queue.commit((state) => [...state, 'second']);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(started, 1);
  release();
  await a;
  assert.deepEqual((await b).next, ['old', 'first', 'second']);
});

test('undo restores only deleted IDs and preserves tasks edited or added later', () => {
  const remaining = [{ id: 'new', title: 'new' }, { id: 'b', title: 'edited' }];
  const deleted = [{ item: { id: 'a', title: 'keep notes' }, index: 1 }];
  const restored = restoreMissingById(remaining, deleted);
  assert.deepEqual(restored, [remaining[0], deleted[0].item, remaining[1]]);
  assert.equal(restoreMissingById(restored, deleted), restored);
});
