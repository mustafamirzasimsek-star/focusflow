import assert from 'node:assert/strict';
import test from 'node:test';
import { createPomodoroCheckpointQueue, NATIVE_POMODORO_KEY, nativePomodoroCompletionId } from '../src/utils/pomodoroCheckpoint.ts';
import { markPomodoroTodo, persistNativePomodoroReceipt, POMODORO_RECEIPT_KEYS, readPendingPomodoro } from '../src/utils/pomodoroReceipt.ts';

const keys = POMODORO_RECEIPT_KEYS;
const completedAt = Date.UTC(2026, 11, 15, 15);
const receipt = {
  id: nativePomodoroCompletionId(completedAt), completedAt, dateKey: '2026-12-15',
  minutes: 25, taskId: 'linked', todoTitle: 'Sample task',
};
const nextPhase = {
  phase: 'kisa_mola', presetId: 'classic', customDurations: {}, cycleCount: 1,
  focusedTodoId: 'linked', endTimestamp: null, pausedSeconds: 300,
};
const tasksKey = 'tasks';
const initial = () => new Map([
  [keys.history, JSON.stringify({'2026-12-14': { minutes: 17, sessions: 1 }, '2026-12-15': { minutes: 10, sessions: 1 }})],
  [keys.daily, JSON.stringify({ dateKey: '2026-12-15', completedSessions: 1, totalFocusMinutes: 10 })],
  [keys.log, JSON.stringify([{ id: 'previous', minutes: 10, mode: 'stopwatch', completedAt: completedAt-60000, todoTitle: null }])],
  [tasksKey, JSON.stringify([{ id: 'linked', pomodoroCount: 2, title: 'Keep existing title' }, { id: 'other', title: 'Keep the other task' }])],
]);

function makeDevice(db, fault = undefined) {
  let done = false;
  const writes = [];
  const io = {
    getItem: async key => db.get(key) ?? null,
    setItem: async (key, value) => {
      writes.push(key);
      if (fault?.key === key && !done) {
        done = true;
        if (fault.after) db.set(key, value);
        throw new Error('Simulated app stop / storage fault');
      }
      db.set(key, value);
    },
  };
  const saveTask = async receipt => {
    const items = JSON.parse(db.get(tasksKey));
    const next = markPomodoroTodo(items, receipt);
    if (next !== items) await io.setItem(tasksKey, JSON.stringify(next));
  };
  const journal = createPomodoroCheckpointQueue(raw => io.setItem(NATIVE_POMODORO_KEY, raw));
  return { io, saveTask, journal, writes };
}

for (const key of [keys.history, keys.daily, tasksKey, keys.log, NATIVE_POMODORO_KEY]) {
  for (const after of [false, true]) {
    test(`reopen after interruption ${after ? 'after' : 'before'} committing ${key}: one receipt in all records`, async () => {
      const db = initial();
      await makeDevice(db).journal.checkpoint({ ...nextPhase, pendingCompletion: receipt });
      const first = makeDevice(db, { key, after });
      await assert.rejects(async () => {
        await persistNativePomodoroReceipt(receipt, receipt.dateKey, first.io, first.saveTask);
        await first.journal.checkpoint(nextPhase);
      });
      // Killed app: start over from the durable checkpoint with entirely new in-memory handles.
      const reopen = makeDevice(db);
      const pending = readPendingPomodoro(db.get(NATIVE_POMODORO_KEY) ?? null);
      if (pending) {
        await persistNativePomodoroReceipt(pending.pendingCompletion, receipt.dateKey, reopen.io, reopen.saveTask);
        await reopen.journal.checkpoint(nextPhase);
      }
      assert.equal(readPendingPomodoro(db.get(NATIVE_POMODORO_KEY)), null);
      assert.equal(JSON.parse(db.get(keys.history))['2026-12-15'].sessions, 2);
      assert.equal(JSON.parse(db.get(keys.history))['2026-12-15'].minutes, 35);
      assert.deepEqual(JSON.parse(db.get(keys.history))['2026-12-14'], { minutes: 17, sessions: 1 });
      assert.equal(JSON.parse(db.get(keys.daily)).completedSessions, 2);
      assert.equal(JSON.parse(db.get(keys.daily)).totalFocusMinutes, 35);
      assert.deepEqual(JSON.parse(db.get(keys.log)).map(x => x.id), [receipt.id, 'previous']);
      assert.equal(JSON.parse(db.get(tasksKey))[0].pomodoroCount, 3);
      assert.equal(JSON.parse(db.get(tasksKey))[1].title, 'Keep the other task');
      assert.equal(JSON.parse(db.get(NATIVE_POMODORO_KEY)).endTimestamp, null);
    });
  }
}

test('a malformed existing focus record is preserved and the pending receipt stays recoverable', async () => {
  const db = initial();
  db.set(keys.history, '{ bad');
  const device = makeDevice(db);
  await device.journal.checkpoint({ ...nextPhase, pendingCompletion: receipt });
  await assert.rejects(persistNativePomodoroReceipt(receipt, receipt.dateKey, device.io, device.saveTask));
  assert.equal(db.get(keys.history), '{ bad');
  assert.deepEqual(readPendingPomodoro(db.get(NATIVE_POMODORO_KEY)).pendingCompletion, receipt);
  assert.deepEqual(device.writes, [NATIVE_POMODORO_KEY]);
});

test('a previous-day recovery does not add to today, resurrect a deleted task or replay an existing log', async () => {
  const db = initial();
  db.set(tasksKey, JSON.stringify([{id:'other',title:'Kept'}]));
  const { io, saveTask } = makeDevice(db);
  const today = '2026-12-16';
  const oldDaily = db.get(keys.daily);
  await persistNativePomodoroReceipt(receipt, today, io, saveTask);
  const state = await persistNativePomodoroReceipt(receipt, today, io, saveTask);
  assert.equal(state.daily.dateKey, today);
  assert.equal(state.daily.completedSessions, 0);
  assert.equal(db.get(keys.daily), oldDaily);
  assert.equal(state.history[receipt.dateKey].sessions, 2);
  assert.equal(state.log.filter(({id}) => id === receipt.id).length, 1);
  assert.deepEqual(JSON.parse(db.get(tasksKey)), [{id:'other',title:'Kept'}]);
});

test('a browser reload recovers a web receipt without duplicating history or linked task once replayed', async () => {
  const db = initial();
  const webReceipt = { ...receipt, id: `web-pomodoro-${completedAt}` };
  const read = () => readPendingPomodoro(JSON.stringify({ ...nextPhase, pendingCompletion: webReceipt }));
  assert.equal(read()?.pendingCompletion.id, webReceipt.id);
  const first = makeDevice(db, { key: keys.log, after: false });
  await assert.rejects(persistNativePomodoroReceipt(webReceipt, receipt.dateKey, first.io, first.saveTask));
  const reopened = makeDevice(db);
  await persistNativePomodoroReceipt(read().pendingCompletion, receipt.dateKey, reopened.io, reopened.saveTask);
  await persistNativePomodoroReceipt(read().pendingCompletion, receipt.dateKey, reopened.io, reopened.saveTask);
  assert.equal(JSON.parse(db.get(keys.history))[receipt.dateKey].minutes, 35);
  assert.equal(JSON.parse(db.get(tasksKey))[0].pomodoroCount, 3);
  assert.equal(JSON.parse(db.get(keys.log)).filter(x => x.id === webReceipt.id).length, 1);
});
