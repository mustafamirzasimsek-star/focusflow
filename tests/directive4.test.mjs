import assert from 'node:assert/strict';
import test from 'node:test';
import { filterTodos } from '../src/utils/todoHelpers.ts';

const SAMPLE_TODOS = [
  {
    id: 't1',
    title: 'Bugün görevi',
    category: 'genel',
    priority: 'orta',
    schedule: 'today',
    completed: false,
    createdAt: 1,
  },
  {
    id: 't2',
    title: 'Eski kayıtsız görev',
    category: 'is',
    priority: 'yuksek',
    completed: false,
    createdAt: 2,
  },
  {
    id: 't3',
    title: 'Yarın planı',
    category: 'kisisel',
    priority: 'orta',
    schedule: 'tomorrow',
    completed: false,
    createdAt: 3,
  },
  {
    id: 't4',
    title: 'Sonra fikri',
    category: 'genel',
    priority: 'dusuk',
    schedule: 'someday',
    completed: false,
    createdAt: 4,
  },
];

test('filterTodos filters schedule="today" including legacy items without schedule', () => {
  const result = filterTodos(SAMPLE_TODOS, {
    status: 'tumu',
    category: 'hepsi',
    schedule: 'today',
    query: '',
  });
  assert.deepEqual(
    result.map((t) => t.id),
    ['t1', 't2']
  );
});

test('filterTodos filters schedule="tomorrow" and schedule="someday" accurately', () => {
  const tomorrow = filterTodos(SAMPLE_TODOS, {
    status: 'tumu',
    category: 'hepsi',
    schedule: 'tomorrow',
    query: '',
  });
  assert.deepEqual(
    tomorrow.map((t) => t.id),
    ['t3']
  );

  const someday = filterTodos(SAMPLE_TODOS, {
    status: 'tumu',
    category: 'hepsi',
    schedule: 'someday',
    query: '',
  });
  assert.deepEqual(
    someday.map((t) => t.id),
    ['t4']
  );
});

test('filterTodos returns all items when schedule is "hepsi" or omitted', () => {
  const allExplicit = filterTodos(SAMPLE_TODOS, {
    status: 'tumu',
    category: 'hepsi',
    schedule: 'hepsi',
    query: '',
  });
  assert.equal(allExplicit.length, 4);

  const allOmitted = filterTodos(SAMPLE_TODOS, {
    status: 'tumu',
    category: 'hepsi',
    query: '',
  });
  assert.equal(allOmitted.length, 4);
});
