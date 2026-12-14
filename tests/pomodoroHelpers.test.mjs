import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampCustomMinutes,
  computePhaseProgressBlocks,
  computeRemainingSeconds,
  formatCountdown,
  getLocalDateKey,
  getNextPomodoroPhase,
  getPhaseDurationSeconds,
  MAX_CUSTOM_MINUTES,
  MIN_CUSTOM_MINUTES,
  POMODORO_CYCLE_LENGTH,
} from '../src/utils/pomodoroHelpers.ts';

test('formatCountdown formats seconds cleanly into MM:SS', () => {
  assert.equal(formatCountdown(1500), '25:00');
  assert.equal(formatCountdown(65), '01:05');
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(-10), '00:00');
});

test('computeRemainingSeconds avoids drift using endTimestamp', () => {
  const now = 1_700_000_000_000;
  assert.equal(computeRemainingSeconds(now + 12_200, now), 13);
  assert.equal(computeRemainingSeconds(now, now), 0);
  assert.equal(computeRemainingSeconds(now - 5_000, now), 0);
});

test('computePhaseProgressBlocks maps elapsed ratio to 15 PS1 blocks', () => {
  assert.equal(computePhaseProgressBlocks(1500, 1500, 15), 0);
  assert.equal(computePhaseProgressBlocks(750, 1500, 15), 8);
  assert.equal(computePhaseProgressBlocks(0, 1500, 15), 15);
});

test('getNextPomodoroPhase transitions to short break and long break after 4 cycles', () => {
  assert.deepEqual(getNextPomodoroPhase('odak', 0), {
    nextPhase: 'kisa_mola',
    nextCycleCount: 1,
  });
  assert.deepEqual(getNextPomodoroPhase('kisa_mola', 1), {
    nextPhase: 'odak',
    nextCycleCount: 1,
  });
  assert.deepEqual(getNextPomodoroPhase('odak', POMODORO_CYCLE_LENGTH - 1), {
    nextPhase: 'uzun_mola',
    nextCycleCount: POMODORO_CYCLE_LENGTH,
  });
  assert.deepEqual(getNextPomodoroPhase('uzun_mola', POMODORO_CYCLE_LENGTH), {
    nextPhase: 'odak',
    nextCycleCount: 0,
  });
});

test('getPhaseDurationSeconds and getLocalDateKey return expected values', () => {
  const preset = {
    id: 'klasik',
    label: '25 / 5',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
  };
  assert.equal(getPhaseDurationSeconds('odak', preset), 1500);
  assert.equal(getPhaseDurationSeconds('kisa_mola', preset), 300);
  assert.equal(getPhaseDurationSeconds('uzun_mola', preset), 900);

  const d = new Date(2026, 10, 5); // Nov 5, 2026
  assert.equal(getLocalDateKey(d), '2026-11-05');
});

test('clampCustomMinutes validates integers 1..180 and rejects invalid input', () => {
  assert.equal(clampCustomMinutes(1), MIN_CUSTOM_MINUTES);
  assert.equal(clampCustomMinutes(42), 42);
  assert.equal(clampCustomMinutes(180), MAX_CUSTOM_MINUTES);
  assert.equal(clampCustomMinutes(' 35 '), 35);
  assert.equal(clampCustomMinutes('042'), 42);
  assert.equal(clampCustomMinutes(240), MAX_CUSTOM_MINUTES);
  assert.equal(clampCustomMinutes('999'), MAX_CUSTOM_MINUTES);

  assert.equal(clampCustomMinutes(0), null);
  assert.equal(clampCustomMinutes('0'), null);
  assert.equal(clampCustomMinutes(-10), null);
  assert.equal(clampCustomMinutes('-5'), null);
  assert.equal(clampCustomMinutes(''), null);
  assert.equal(clampCustomMinutes('   '), null);
  assert.equal(clampCustomMinutes('abc'), null);
  assert.equal(clampCustomMinutes('25.5'), null);
  assert.equal(clampCustomMinutes('25dk'), null);
  assert.equal(clampCustomMinutes(Number.NaN), null);
  assert.equal(clampCustomMinutes(Number.POSITIVE_INFINITY), null);
});

test('getPhaseDurationSeconds honors custom minutes and formatCountdown handles 3-digit minutes', () => {
  const preset = {
    id: 'klasik',
    label: '25 / 5',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
  };
  assert.equal(getPhaseDurationSeconds('odak', preset, 42), 2520);
  assert.equal(getPhaseDurationSeconds('kisa_mola', preset, 8), 480);
  assert.equal(getPhaseDurationSeconds('odak', preset, null), 1500);
  assert.equal(getPhaseDurationSeconds('odak', preset, 0), 1500);
  assert.equal(formatCountdown(180 * 60), '180:00');
});
