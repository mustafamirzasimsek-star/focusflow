import assert from 'node:assert/strict';
import test from 'node:test';
import { applyThemeFinish, normalizeThemeFinishHistory } from '../src/types/todo.ts';

test('palette checks restore their own last-used finish even after reload', () => {
  const initial = { themeMode: 'klasik', liquidGlass: false, language: 'tr' };
  const first = applyThemeFinish(initial, 'klasik', true);
  const second = applyThemeFinish(first, 'bios', false);
  const stored = JSON.parse(JSON.stringify(second));
  stored.themeFinishHistory = normalizeThemeFinishHistory(stored.themeFinishHistory, stored.themeMode, stored.liquidGlass);
  assert.equal(applyThemeFinish(stored, 'klasik').liquidGlass, true);
  assert.equal(applyThemeFinish(stored, 'bios').liquidGlass, false);
  assert.equal(applyThemeFinish(stored, 'klasik').language, 'tr');
});

test('old settings are preserved, invalid stored keys rejected, and Ultra does not overwrite finishes', () => {
  const map = normalizeThemeFinishHistory({ bios: false, klasik: 'invalid', bogus: true, 'ultra-liquid': true }, 'klasik', true);
  assert.deepEqual(map, { bios: false, klasik: true });
  const classic = { themeMode: 'klasik', liquidGlass: true, themeFinishHistory: map };
  const ultra = applyThemeFinish(classic, 'ultra-liquid', false);
  assert.equal(ultra.liquidGlass, true);
  assert.strictEqual(ultra.themeFinishHistory, map);
  assert.equal(applyThemeFinish(ultra, 'bios').liquidGlass, false);
  assert.equal(applyThemeFinish(ultra, 'rose').liquidGlass, true);
});

test('initial palette is remembered without having to press its matte button first', () => {
  const initial = { themeMode: 'klasik', liquidGlass: false };
  const second = applyThemeFinish(initial, 'bios', true);
  assert.equal(applyThemeFinish(second, 'klasik').liquidGlass, false);
});
