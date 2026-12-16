import assert from 'node:assert/strict';
import test from 'node:test';
import { sumRecentFocusMinutes } from '../src/utils/focusSummary.ts';

test('14-day total includes today and the 13 prior local dates, not stale or future records', () => {
  assert.equal(sumRecentFocusMinutes({
    '2027-01-06': { minutes: 35 },
    '2026-12-24': { minutes: 25 },
    '2026-12-23': { minutes: 60 },
    '2027-01-07': { minutes: 120 },
  }, new Date(2027, 0, 6, 20)), 60);
});
