import assert from 'node:assert/strict';
import test from 'node:test';
import {
  appendSessionLogEntry,
  formatSessionTimeTr,
} from '../src/storage/sessionLogStorage.ts';
import {
  getGreetingTr,
  getSubtaskProgress,
  toggleSubtaskInList,
} from '../src/utils/todoHelpers.ts';

test('getSubtaskProgress computes done and total subtask counts safely', () => {
  assert.deepEqual(
    getSubtaskProgress({
      id: '1',
      title: 'Test',
      category: 'genel',
      priority: 'orta',
      completed: false,
      createdAt: 1,
    }),
    { done: 0, total: 0 }
  );

  assert.deepEqual(
    getSubtaskProgress({
      id: '2',
      title: 'With subtasks',
      category: 'is',
      priority: 'yuksek',
      completed: false,
      createdAt: 1,
      subtasks: [
        { id: 's1', title: 'Step 1', done: true },
        { id: 's2', title: 'Step 2', done: false },
        { id: 's3', title: 'Step 3', done: true },
      ],
    }),
    { done: 2, total: 3 }
  );
});

test('toggleSubtaskInList immutably flips only the targeted subtask', () => {
  const initial = [
    { id: 'a', title: 'İlk adım', done: false },
    { id: 'b', title: 'İkinci adım', done: true },
  ];
  const toggled = toggleSubtaskInList(initial, 'a');
  assert.equal(toggled[0].done, true);
  assert.equal(toggled[1].done, true);
  assert.equal(initial[0].done, false);

  const toggledBack = toggleSubtaskInList(toggled, 'b');
  assert.equal(toggledBack[0].done, true);
  assert.equal(toggledBack[1].done, false);
});

test('getGreetingTr returns natural Turkish time-of-day greetings', () => {
  assert.equal(getGreetingTr(7), 'Günaydın');
  assert.equal(getGreetingTr(11), 'Günaydın');
  assert.equal(getGreetingTr(14), 'İyi günler');
  assert.equal(getGreetingTr(19), 'İyi akşamlar');
  assert.equal(getGreetingTr(23), 'İyi geceler');
  assert.equal(getGreetingTr(2), 'İyi geceler');
});

test('appendSessionLogEntry prepends newest entry and enforces maxItems cap', () => {
  const e1 = { id: '1', mode: 'pomodoro', minutes: 25, todoTitle: 'A', completedAt: 1000 };
  const e2 = { id: '2', mode: 'stopwatch', minutes: 12, todoTitle: 'B', completedAt: 2000 };
  const e3 = { id: '3', mode: 'pomodoro', minutes: 50, todoTitle: null, completedAt: 3000 };

  let list = appendSessionLogEntry([], e1, 2);
  list = appendSessionLogEntry(list, e2, 2);
  list = appendSessionLogEntry(list, e3, 2);

  assert.equal(list.length, 2);
  assert.equal(list[0].id, '3');
  assert.equal(list[1].id, '2');
});

test('formatSessionTimeTr formats timestamp into HH:MM cleanly', () => {
  const d = new Date(2026, 11, 5, 9, 5, 0);
  assert.equal(formatSessionTimeTr(d.getTime()), '09:05');

  const d2 = new Date(2026, 11, 5, 14, 30, 0);
  assert.equal(formatSessionTimeTr(d2.getTime()), '14:30');
});
