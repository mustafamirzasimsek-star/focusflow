import assert from 'node:assert/strict';
import test from 'node:test';
import { createPomodoroCheckpointQueue, nativePomodoroCompletionId } from '../src/utils/pomodoroCheckpoint.ts';
import { advancePomodoroCheckpoint, restorePomodoroTimer } from '../src/utils/pomodoroHelpers.ts';
import { appendSessionLogEntry } from '../src/storage/sessionLogStorage.ts';
const now = 1_750_000_000_000;
const preset = { id: 'classic', label: '25 / 5', focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15 };
const run = { phase: 'odak', presetId: preset.id, customDurations: { odak: 10, uzun_mola: 9 }, cycleCount: 3, focusedTodoId: 'existing-task', endTimestamp: now + 105_000, pausedSeconds: null };

test('running then paused timer restores across separate boots without rewriting a running tick', async () => {
  let raw = null;
  let writes = 0;
  const queue = createPomodoroCheckpointQueue(async (value) => { raw = value; writes++; });
  await queue.checkpoint(run);
  await queue.checkpoint(run);
  assert.equal(writes, 1);
  const afterRestart = restorePomodoroTimer(raw, [preset], now + 35_500);
  assert.equal(afterRestart.remainingSeconds, 70);
  assert.equal(afterRestart.focusedTodoId, 'existing-task');

  await queue.checkpoint({ ...run, endTimestamp: null, pausedSeconds: afterRestart.remainingSeconds });
  const pausedAfterRestart = restorePomodoroTimer(raw, [preset], now + 999_000);
  assert.equal(pausedAfterRestart.remainingSeconds, 70);
  assert.equal(pausedAfterRestart.endTimestamp, null);
});

test('a rejected expiry write keeps the original deadline, then its durable replacement cannot replay it', async () => {
  let raw = JSON.stringify(run);
  const next = advancePomodoroCheckpoint(run, preset);
  let failNext = true;
  const queue = createPomodoroCheckpointQueue(async (value) => {
    if (failNext) { failNext = false; throw new Error('test write fault'); }
    raw = value;
  });
  await assert.rejects(queue.checkpoint(next));
  assert.equal(restorePomodoroTimer(raw, [preset], now + 600_000).endTimestamp, run.endTimestamp);
  await queue.checkpoint(next);
  const resumed = restorePomodoroTimer(raw, [preset], now + 600_000);
  assert.equal(resumed.endTimestamp, null);
  assert.equal(resumed.phase, 'uzun_mola');
  assert.equal(resumed.cycleCount, 4);
  assert.equal(resumed.remainingSeconds, 540);
  assert.equal(resumed.focusedTodoId, 'existing-task');
});

test('the newest reset wins even when pause and reset arrive during an older write', async () => {
  let unblock;
  const gate = new Promise((resolve) => { unblock = resolve; });
  const writes = [];
  const queue = createPomodoroCheckpointQueue(async (raw) => {
    if (!writes.length) await gate;
    writes.push(JSON.parse(raw));
  });
  const pause = { ...run, endTimestamp: null, pausedSeconds: 88 };
  const reset = { ...pause, pausedSeconds: 600 };
  const pending = [queue.checkpoint(run), queue.checkpoint(pause), queue.checkpoint(reset)];
  assert.equal(writes.length, 0);
  unblock();
  await Promise.all(pending);
  assert.deepEqual(writes, [run, pause, reset]);
});

test('a stale checkpoint uses the same log ID and cannot append the same session twice', () => {
  const completedId = nativePomodoroCompletionId(run.endTimestamp);
  const entry = { id: completedId, mode: 'pomodoro', minutes: 10, completedAt: run.endTimestamp };
  const initial = appendSessionLogEntry([], entry);
  assert.equal(appendSessionLogEntry(initial, { ...entry }), initial);
  const reopened = restorePomodoroTimer(JSON.stringify(run), [preset], now + 600_000);
  assert.equal(nativePomodoroCompletionId(reopened.endTimestamp), completedId);
  assert.notEqual(nativePomodoroCompletionId(run.endTimestamp + 1), completedId);
});
