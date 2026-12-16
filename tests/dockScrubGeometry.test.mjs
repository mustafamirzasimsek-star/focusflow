import assert from 'node:assert/strict';
import test from 'node:test';
import { dockProgressAtX, dockSelectionAtX, isDockDropInBounds } from '../src/components/nav/dockScrubGeometry.ts';

test('dock tracks X freely off the bar and reverses without changing rounding', () => {
  assert.equal(dockProgressAtX(35, 70, 8, 4), 0);
  assert.equal(dockProgressAtX(113, 70, 8, 4), 1);
  assert.equal(dockProgressAtX(230, 70, 8, 4), 2.5);
  assert.equal(dockProgressAtX(113, 70, 8, 4), 1);
  assert.equal(dockProgressAtX(-50, 70, 8, 4), 0);
  assert.equal(dockProgressAtX(400, 70, 8, 4), 3);
});
test('only drop applies the vertical bounds; outside finishes are not valid', () => {
  assert.equal(isDockDropInBounds(230, -140, 304, 48), false);
  assert.equal(dockSelectionAtX(230, 70, 8, 4, -1), 3);
  assert.equal(isDockDropInBounds(230, 12, 304, 48), true);
  assert.equal(isDockDropInBounds(230, -9, 304, 48), true);
  assert.equal(isDockDropInBounds(330, 12, 304, 48), false);
});
