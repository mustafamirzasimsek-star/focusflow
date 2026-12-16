import test from 'node:test';
import assert from 'node:assert/strict';
import { glassTint } from '../src/theme/glassTokens.ts';

test('selective glass keeps color and a high-opacity tint; opaque mode uses the original palette', () => {
  assert.equal(glassTint('#f1efea', false, true), 'rgba(241, 239, 234, 0.91)');
  assert.equal(glassTint('#111315', true, true), 'rgba(17, 19, 21, 0.87)');
  assert.equal(glassTint('#111315', true, false), '#111315');
  assert.equal(glassTint('transparent', true, true), 'transparent');
});
