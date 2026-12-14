import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCategoryLabel,
  getPriorityLabel,
  getScheduleLabel,
  getThemeDisplay,
  resolveDefaultLanguage,
  translateText,
} from '../src/i18n/core.ts';
import { getLast7DaysSeries } from '../src/storage/focusHistoryStorage.ts';
import { translateAuthErrorTr } from '../src/utils/syncHelpers.ts';
import { createStarterTodos, formatRelativeTimeTr, getGreetingTr } from '../src/utils/todoHelpers.ts';

test('i18n core resolves locales and translates domain labels cleanly', () => {
  assert.equal(resolveDefaultLanguage('tr-TR'), 'tr');
  assert.equal(resolveDefaultLanguage('en-US'), 'en');
  assert.equal(translateText('en', 'Görevler', 'Tasks'), 'Tasks');
  assert.equal(translateText('tr', 'Görevler', 'Tasks'), 'Görevler');
  assert.equal(getCategoryLabel('is', 'en'), 'Work');
  assert.equal(getPriorityLabel('yuksek', 'en'), 'High');
  assert.equal(getScheduleLabel('today', 'en'), 'Today');
  assert.equal(getThemeDisplay('klasik', 'en').label, 'Warm Ivory');
});

test('helpers support both English and Turkish output', () => {
  const enStarter = createStarterTodos(1_700_000_000_000, 'en');
  assert.equal(enStarter.length, 3);
  assert.match(enStarter[0].title, /Explore memory card/i);
  assert.equal(getGreetingTr(9, 'en'), 'Good morning');
  assert.equal(formatRelativeTimeTr(1_700_000_000_000, 1_700_000_300_000, 'en'), '5m');
  assert.match(translateAuthErrorTr('Invalid login credentials', 'en'), /Incorrect email/i);

  const enSeries = getLast7DaysSeries({}, '2026-12-14', 'en');
  assert.equal(enSeries.length, 7);
  assert.equal(enSeries[6].shortLabel, 'Mon');
});
