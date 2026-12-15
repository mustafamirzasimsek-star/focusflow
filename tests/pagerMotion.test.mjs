import test from 'node:test';
import assert from 'node:assert/strict';
import { clampPage, finishPageDrag, isRemotePageJump } from '../src/utils/pagerMotion.ts';

test('tab flings commit only one page and stay within the dock', () => {
  assert.equal(finishPageDrag(0, 2.6, -2500, 3), 1);
  assert.equal(finishPageDrag(3, 0.2, 2600, 3), 2);
  assert.equal(finishPageDrag(0, -0.8, 2200, 3), 0);
  assert.equal(finishPageDrag(3, 3.6, -2800, 3), 3);
});
test('a gentle drag settles to the closest reachable page', () => {
  assert.equal(finishPageDrag(1, 1.3, 25, 3), 1);
  assert.equal(finishPageDrag(1, 1.65, 25, 3), 2);
  assert.equal(finishPageDrag(2, 1.1, 25, 3), 1);
  assert.equal(clampPage(-0.3, 3), 0);
});
test('skip intermediate pages on direct remote jumps without losing adjacent continuity', () => {
  assert.equal(isRemotePageJump(0, 1), false);
  assert.equal(isRemotePageJump(0.53, 2), true);
  assert.equal(isRemotePageJump(2.86, 0), true);
  assert.equal(isRemotePageJump(1.4, 1), false);
});
