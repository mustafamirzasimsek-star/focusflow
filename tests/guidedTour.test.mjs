import assert from 'node:assert/strict';
import test from 'node:test';
import { getGuidedTourSteps, getTourSpotlight } from '../src/components/onboarding/guidedTour.ts';

test('Tour has 15 bilingual deduplicated landmarks across all four tabs in order', () => {
  const tr = getGuidedTourSteps('tr');
  const en = getGuidedTourSteps('en');
  assert.equal(tr.length, 15);
  assert.deepEqual([...new Set(tr.map(x => x.path))], ['/', '/pomodoro', '/countdown', '/profile']);
  assert.deepEqual(tr.map(x => x.route), en.map(x => x.route));
  assert.deepEqual([...new Set(tr.map(x => x.tab))], ['Liste', 'Odak', 'Geri Sayım', 'Profil']);
  assert.deepEqual([...new Set(en.map(x => x.tab))], ['List', 'Focus', 'Countdown', 'Profile']);
  assert.ok(tr.every((x, i) => x.title !== en[i].title && x.body !== en[i].body));
  assert.equal(new Set(tr.map(x => x.target)).size, 15);
  for (const id of ['search', 'theme', 'settings', 'countdown-add', '2048', 'mascot', 'weekly']) {
    assert.ok(tr.some(x => x.target === id));
  }
});

test('Tour spotlight clamps edge controls and ignores offscreen/stale dimensions', () => {
  assert.deepEqual(getTourSpotlight({ x: 0, y: 43, width: 44, height: 44 }, 320, 640), { x: 2, y: 39, width: 46, height: 52 });
  assert.equal(getTourSpotlight({ x: 350, y: 43, width: 44, height: 44 }, 320, 640), null);
  assert.equal(getTourSpotlight({ x: 10, y: 760, width: 44, height: 44 }, 320, 640), null);
  assert.equal(getTourSpotlight({ x: 10, y: Infinity, width: 44, height: 44 }, 320, 640), null);
});

test('Identical/sub-pixel spotlight samples reuse state without losing real movement', async () => {
  const { stableTourSpot } = await import('../src/components/onboarding/guidedTour.ts');
  const source = { stage: 3, id: 'mascot', rect: { x: 5, y: 20, width: 46, height: 46 } };
  const jittered = { ...source, rect: { ...source.rect, x: 5.2 } };
  const moved = { ...source, rect: { ...source.rect, x: 6 } };
  const fallback = { ...source, id: 'list-header' };
  const next = { ...source, stage: 4 };
  assert.equal(stableTourSpot(source, jittered), source);
  assert.equal(stableTourSpot(source, moved), moved);
  assert.equal(stableTourSpot(source, fallback), fallback);
  assert.equal(stableTourSpot(source, next), next);
});
