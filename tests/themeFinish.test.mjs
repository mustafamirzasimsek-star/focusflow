import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME_MODES, normalizeGlassFinish } from '../src/types/todo.ts';

test('legacy settings keep only Crystal glass, and either explicit finish survives on every palette', () => {
  for (const palette of THEME_MODES) {
    assert.equal(normalizeGlassFinish(undefined,palette),palette === 'liquid');
    assert.equal(normalizeGlassFinish(true,palette),true);
    assert.equal(normalizeGlassFinish(false,palette),false);
    assert.equal(normalizeGlassFinish('true',palette),palette === 'liquid');
  }
});
