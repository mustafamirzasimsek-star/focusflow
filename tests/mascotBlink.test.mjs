import test from 'node:test';
import assert from 'node:assert/strict';
import { mascotBlinkAt } from '../src/components/onboarding/mascotBlink.ts';

test('All four mascot blinks retain the previous opacity curve', () => {
  for (const center of [0.68, 0.56, 0.76, 0.43]) {
    for (let n = 0; n <= 10000; n++) {
      const p = n / 10000;
      const start = center - 0.02, end = center + 0.025;
      let old;
      if (p <= start || p >= end) old = 0;
      else if (p <= center) old = (p - start) / 0.02;
      else old = 1 - (p - center) / 0.025;
      assert.ok(Math.abs(old - mascotBlinkAt(p, center)) < 1e-12);
    }
    assert.equal(mascotBlinkAt(center, center), 1);
  }
});

test('Blink opacity only needs fresh values near each blink: same pose stays fixed', () => {
  const perCycle = 300;
  for (const center of [0.68, 0.56, 0.76, 0.43]) {
    const frames = Array.from({ length: perCycle }, (_, i) => mascotBlinkAt(i / perCycle, center));
    const updates = frames.filter((value, i) => i === 0 || value !== frames[i-1]).length;
    assert.ok(updates <= 16, `expected no more than 16 updates, got ${updates}`);
  }
});
