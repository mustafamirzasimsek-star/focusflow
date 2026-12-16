import assert from 'node:assert/strict';
import test from 'node:test';
import { createCountdownAlerts } from '../src/utils/countdownAlerts.ts';

const event = (id, targetMs) => ({ id, title: id, targetMs });

test('a countdown alerts once and ignores historical deadlines on boot and reload', () => {
  const old = event('old', 5);
  const active = event('active', 20);
  const alerts = createCountdownAlerts();
  alerts.sync([old, active], 10);
  assert.deepEqual(alerts.tick(19), { due: [], nextTarget: 20 });
  assert.deepEqual(alerts.tick(20).due, [active]);
  alerts.sync([old, active], 20);
  assert.deepEqual(alerts.tick(30).due, []);
  const restarted = createCountdownAlerts();
  restarted.sync([old, active], 30);
  assert.deepEqual(restarted.tick(30).due, []);
});

test('changed deadlines replace their previous alarms and removed ones never ring', () => {
  const alerts = createCountdownAlerts();
  alerts.sync([event('a', 14), event('b', 15)], 10);
  const moved = event('b', 30);
  alerts.sync([moved], 12);
  assert.deepEqual(alerts.tick(15), { due: [], nextTarget: 30 });
  assert.deepEqual(alerts.tick(30).due, [moved]);
  alerts.sync([moved], 20); // clock travel doesn’t re-arm an already delivered deadline
  assert.deepEqual(alerts.tick(30).due, []);
});

test('resuming can skip missed events without suppressing future events', () => {
  const alerts = createCountdownAlerts();
  const missed = event('missed', 20);
  const next = event('next', 40);
  alerts.sync([missed, next], 10);
  alerts.sync([missed, next], 30, true);
  assert.deepEqual(alerts.tick(30), { due: [], nextTarget: 40 });
  assert.deepEqual(alerts.tick(40).due, [next]);
});
