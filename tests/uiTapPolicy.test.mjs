import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { isAudibleUiControl, soundPriority } from '../src/utils/uiTapPolicy.ts';
import { createSoundPlaybackGate } from '../src/utils/soundPlaybackGate.ts';

test('only intentional clicks on enabled controls produce interface audio', () => {
  const control = { closest: () => null };
  const disabledControl = { closest: () => ({}) };
  assert.equal(isAudibleUiControl({ isTrusted: true, button: 0, target: { closest: () => control } }), true);
  assert.equal(isAudibleUiControl({ isTrusted: true, button: 0, target: { closest: () => disabledControl } }), false);
  assert.equal(isAudibleUiControl({ isTrusted: true, button: 0, target: { closest: () => null } }), false);
  assert.equal(isAudibleUiControl({ isTrusted: false, button: 0, target: { closest: () => control } }), false);
  assert.equal(isAudibleUiControl({ isTrusted: true, button: 2, target: { closest: () => control } }), false);
});

test('the very short button cue cannot cut off app events or overlap an alert', () => {
  const gate = createSoundPlaybackGate(() => 0);
  const tap = gate.request(soundPriority(false, true, false), 78);
  assert.ok(tap?.canPlay());
  const completion = gate.request(soundPriority(false, false, false), 145);
  assert.ok(completion?.canPlay());
  assert.equal(tap.canPlay(), false);
  const alarm = gate.request(soundPriority(true, false, false), 465);
  assert.ok(alarm?.canPlay());
  assert.equal(gate.request(soundPriority(false, true, false), 78), null);
  gate.setEnabled(false);
  assert.equal(alarm.canPlay(), false);
});

test('the original button cue is mono, under 80ms and has no clipped samples', () => {
  const wav = readFileSync(new URL('../assets/sounds/ui_tap.wav', import.meta.url));
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal((wav.length - 44) / 48000, 0.078);
  let peak = 0;
  for (let i = 44; i < wav.length; i += 2) peak = Math.max(peak, Math.abs(wav.readInt16LE(i)));
  assert.ok(peak > 4800 && peak < 7000);
});
