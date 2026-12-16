import assert from 'node:assert/strict';
import test from 'node:test';
import { sourceInHost, targetInHost, isVisibleFlightRect } from '../src/components/nav/focusFlightGeometry.ts';

test('focus handoff lands in the same position even if measured on a scaled, moving pane', () => {
  const host = { x: 12, y: 14, w: 400, h: 650 };
  const moving = { x: 280, y: 30, w: 390, h: 633.75 };
  const target = { x: 299.5, y: 225, w: 351, h: 58.5 };
  assert.deepEqual(targetInHost(target, moving, host), { x: 20, y: 200, w: 360, h: 60 });
  const source = sourceInHost({ x: 30, y: 300, w: 360, h: 87 }, host);
  assert.deepEqual(source, { x: 18, y: 286, w: 360, h: 87 });
});
test('clipped or offscreen task cards fall back to ordinary navigation', () => {
  const host = { x: 0, y: 0, w: 320, h: 600 };
  assert.equal(isVisibleFlightRect({ x: 12, y: 450, w: 296, h: 70 }, host), true);
  assert.equal(isVisibleFlightRect({ x: 12, y: -15, w: 296, h: 70 }, host), false);
  assert.equal(isVisibleFlightRect({ x: 12, y: 575, w: 296, h: 70 }, host), false);
});
