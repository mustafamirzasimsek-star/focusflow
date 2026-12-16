import assert from 'node:assert/strict';
import test from 'node:test';
import { getOnboardingScenes } from '../src/components/onboarding/onboardingData.ts';
import {
  DEFAULT_ONBOARDING_STATE,
  isOnboardingDevToolsEnabled,
  shouldShowOnboardingOnBoot,
} from '../src/storage/onboardingStorage.ts';

test('shouldShowOnboardingOnBoot shows onboarding on first launch in both dev and prod', () => {
  assert.equal(shouldShowOnboardingOnBoot(DEFAULT_ONBOARDING_STATE, false), true);
  assert.equal(shouldShowOnboardingOnBoot(DEFAULT_ONBOARDING_STATE, true), true);
});

test('shouldShowOnboardingOnBoot hides onboarding when completed without devForceShow', () => {
  const completedState = { completed: true, devForceShow: false };
  assert.equal(shouldShowOnboardingOnBoot(completedState, false), false);
  assert.equal(shouldShowOnboardingOnBoot(completedState, true), false);
});

test('shouldShowOnboardingOnBoot honors devForceShow in dev but ignores it in prod', () => {
  const forcedCompletedState = { completed: true, devForceShow: true };
  assert.equal(shouldShowOnboardingOnBoot(forcedCompletedState, true), true);
  assert.equal(shouldShowOnboardingOnBoot(forcedCompletedState, false), false);
});

test('shouldShowOnboardingOnBoot shows onboarding again after completion is reset', () => {
  const resetState = { completed: false, devForceShow: false };
  assert.equal(shouldShowOnboardingOnBoot(resetState, false), true);
  assert.equal(shouldShowOnboardingOnBoot(resetState, true), true);
});

test('isOnboardingDevToolsEnabled returns false in non-dev Node environment', () => {
  assert.equal(isOnboardingDevToolsEnabled(), false);
});


test('onboarding has a distinct, matching final scene in Turkish and English', () => {
  const tr = getOnboardingScenes('tr');
  const en = getOnboardingScenes('en');
  assert.deepEqual(tr.map((scene) => scene.id), en.map((scene) => scene.id));
  assert.equal(new Set(tr.map((scene) => scene.id)).size, tr.length);
  assert.deepEqual(tr.map(({ id }) => id), ['tasks', 'focus', 'dates', 'launch']);
  assert.match(tr[2].title, /tarih/);
  assert.match(en[2].title, /dates/);
  assert.equal(tr.at(-1).id, 'launch');
  assert.equal(tr.at(-1).primaryLabel, 'Başlayalım');
  assert.equal(en.at(-1).primaryLabel, "Let's get started");
});
