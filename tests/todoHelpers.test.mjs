import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeMemoryStats,
  createStarterTodos,
  filterTodos,
  formatRelativeTimeTr,
  hasCustomizedStarterText,
  localizeStarterTodo,
  MEMORY_CARD_CAPACITY,
  sortTodos,
} from '../src/utils/todoHelpers.ts';

test('createStarterTodos creates 3 Turkish starter tasks with valid fields', () => {
  const now = 1_700_000_000_000;
  const starter = createStarterTodos(now);
  assert.equal(starter.length, 3);
  assert.equal(starter.filter((t) => !t.completed).length, 2);
  assert.equal(starter.filter((t) => t.completed).length, 1);
  assert.ok(starter.every((t) => t.title.length > 0));
});

test('filterTodos handles Turkish case-insensitive search, category, and status', () => {
  const todos = createStarterTodos(1_700_000_000_000);

  const byTurkishQuery = filterTodos(todos, {
    status: 'tumu',
    category: 'hepsi',
    query: 'İŞLERİNİ',
  });
  assert.equal(byTurkishQuery.length, 1);
  assert.equal(byTurkishQuery[0].id, 'starter-2');

  const activeOnly = filterTodos(todos, {
    status: 'aktif',
    category: 'hepsi',
    query: '',
  });
  assert.equal(activeOnly.length, 2);

  const personalDone = filterTodos(todos, {
    status: 'tamamlanan',
    category: 'kisisel',
    query: '',
  });
  assert.equal(personalDone.length, 1);
  assert.equal(personalDone[0].id, 'starter-3');
});

test('sortTodos places active tasks first ordered by priority and completed tasks last', () => {
  const now = 1_700_000_000_000;
  const unsorted = [
    {
      id: 'done-high',
      title: 'Tamamlanan yüksek',
      category: 'acil',
      priority: 'yuksek',
      completed: true,
      createdAt: now,
      completedAt: now,
    },
    {
      id: 'active-low',
      title: 'Aktif düşük',
      category: 'genel',
      priority: 'dusuk',
      completed: false,
      createdAt: now - 1000,
    },
    {
      id: 'active-high',
      title: 'Aktif yüksek',
      category: 'acil',
      priority: 'yuksek',
      completed: false,
      createdAt: now - 2000,
    },
  ];

  const sorted = sortTodos(unsorted, 'oncelik');
  assert.deepEqual(
    sorted.map((t) => t.id),
    ['active-high', 'active-low', 'done-high']
  );

  const sortedByDate = sortTodos(unsorted, 'tarih');
  assert.deepEqual(
    sortedByDate.map((t) => t.id),
    ['active-low', 'active-high', 'done-high']
  );
});

test('computeMemoryStats fits 15 PS1 memory card blocks both under and over capacity', () => {
  const starter = createStarterTodos(1_700_000_000_000);
  const stats = computeMemoryStats(starter);
  assert.equal(stats.totalBlocks, MEMORY_CARD_CAPACITY);
  assert.equal(stats.activeBlocks, 2);
  assert.equal(stats.completedBlocks, 1);
  assert.equal(stats.usedBlocks, 3);
  assert.equal(stats.isFull, false);

  const many = Array.from({ length: 24 }).map((_, idx) => ({
    id: `t-${idx}`,
    title: `Görev ${idx}`,
    category: 'genel',
    priority: 'orta',
    completed: idx % 3 === 0,
    createdAt: idx,
  }));
  const overStats = computeMemoryStats(many);
  assert.equal(overStats.usedBlocks, MEMORY_CARD_CAPACITY);
  assert.equal(overStats.isFull, true);
  assert.ok(overStats.activeBlocks > 0);
  assert.ok(overStats.completedBlocks > 0);
});

test('formatRelativeTimeTr formats Turkish relative durations cleanly', () => {
  const now = 1_700_000_000_000;
  assert.equal(formatRelativeTimeTr(now - 20_000, now), 'az önce');
  assert.equal(formatRelativeTimeTr(now - 15 * 60_000, now), '15 dk');
  assert.equal(formatRelativeTimeTr(now - 3 * 3_600_000, now), '3 sa');
  assert.equal(formatRelativeTimeTr(now - 2 * 86_400_000, now), '2 gün');
});


test('starter titles, notes and substeps follow both languages without replacing data', () => {
  const [first, second, third] = createStarterTodos(10000000, 'en');
  const [firstTr, secondTr, thirdTr] = createStarterTodos(10000000, 'tr');
  const progressing = {
    ...second, completed: true, completedAt: 123, pomodoroCount: 4, schedule: 'tomorrow',
    subtasks: [{ ...second.subtasks[0], done: true }, second.subtasks[1]],
  };
  assert.equal(localizeStarterTodo(first, 'tr').title, firstTr.title);
  assert.equal(localizeStarterTodo(first, 'tr').note, firstTr.note);
  assert.equal(localizeStarterTodo(third, 'tr').title, thirdTr.title);
  const translated = localizeStarterTodo(progressing, 'tr');
  assert.equal(translated.note, secondTr.note);
  assert.equal(translated.subtasks[0].title, secondTr.subtasks[0].title);
  assert.deepEqual(translated.subtasks.map((s) => s.done), [true, false]);
  for (const field of ['id', 'createdAt', 'completedAt', 'completed', 'pomodoroCount', 'schedule']) {
    assert.equal(translated[field], progressing[field]);
  }
  assert.deepEqual(localizeStarterTodo(translated, 'en'), progressing);
  assert.equal(first.title, 'Explore memory card task slots');
});
test('keeps custom starter content and all tasks created by the user', () => {
  const [first, second] = createStarterTodos(10000000, 'en');
  const customTitle = { ...first, title: 'Yarın sunum' };
  const customNote = { ...first, note: 'Ders notlarım' };
  const customSubtask = { ...second, subtasks: [second.subtasks[0], { ...second.subtasks[1], title: 'My step' }] };
  const added = { ...first, id: 'own-task' };
  const optedOut = { ...first, starterTextCustomized: true };
  for (const todo of [customTitle, customNote, customSubtask, added, optedOut]) {
    assert.equal(localizeStarterTodo(todo, 'tr'), todo);
  }
  assert.equal(hasCustomizedStarterText(first, localizeStarterTodo(first, 'tr'), 'tr'), false);
  assert.equal(hasCustomizedStarterText(first, customTitle, 'tr'), true);
  assert.equal(hasCustomizedStarterText(first, first, 'tr'), true);
  assert.equal(hasCustomizedStarterText(added, customTitle, 'tr'), false);
});
