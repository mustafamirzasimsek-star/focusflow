import assert from 'node:assert/strict';
import test from 'node:test';
import { beginsGlassDrag, extendGlassDeadline, GLASS_SCROLL_QUIET_MS, GLASS_SETTLE_MS } from '../src/theme/glassMotionBudget.ts';

test('a press does not count as a drag until horizontal or vertical displacement reaches five pixels', () => {
  assert.equal(beginsGlassDrag(14, 14, 10, 10), false);
  assert.equal(beginsGlassDrag(5, 10, 10, 10), true);
  assert.equal(beginsGlassDrag(10, 15, 10, 10), true);
});
test('scroll bursts extend the lens pause without shortening the press settling window', () => {
  let deadline = extendGlassDeadline(0, 100, GLASS_SETTLE_MS);
  deadline = extendGlassDeadline(deadline, 110, GLASS_SCROLL_QUIET_MS);
  assert.equal(deadline, 400);
  deadline = extendGlassDeadline(deadline, 390, GLASS_SCROLL_QUIET_MS);
  assert.equal(deadline, 540);
});
