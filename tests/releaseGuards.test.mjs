import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the Pro paywall stays hidden while purchases are only a local sandbox', () => {
  const flag = read('src/types/subscription.ts').match(/export const SHOW_SUBSCRIPTIONS = (true|false);/)?.[1];
  const provider = read('src/context/SubscriptionContext.tsx');
  const purchase = provider.slice(provider.indexOf('const purchasePlan'), provider.indexOf('const restorePurchases'));
  // Showing prices without a real store purchase breaks App Store 3.1.1 and Play billing rules.
  if (purchase.includes("billingMode: 'sandbox'")) assert.equal(flag, 'false');
});

test('the guided tour promises no replay while replay stays a developer tool', () => {
  const tour = read('src/components/onboarding/guidedTour.ts');
  assert.doesNotMatch(tour, /yeniden açarsın|replay this tour/);
});

test('the focus reset asks for a second tap before discarding progress', () => {
  const screen = read('src/app/(tabs)/pomodoro.tsx');
  assert.match(screen, /onPress=\{handleResetPress\}/);
  assert.match(screen, /Sıfırlamak için tekrar dokun/);
});

test('today counters roll over at midnight while the app stays open', () => {
  const data = read('src/context/AppDataContext.tsx');
  assert.match(data, /msUntilNextLocalMidnight\(\)/);
  assert.match(data, /rollDailyStatsToToday\(prev, getLocalDateKey\(\)\)/);
});

test('native sign-in offers a working forgot-password route', () => {
  const card = read('src/components/auth/AuthTerminalCard.tsx');
  assert.match(card, /openWebPasswordReset/);
  assert.match(read('src/utils/legalLinks.ts'), /WEB_PASSWORD_RESET_URL = 'https:\/\/mustafamirzasimsek\.github\.io\/focusflow\/profile'/);
});

test('store builds ship the Butino icon and EAS profiles', () => {
  const app = JSON.parse(read('app.json')).expo;
  assert.equal(app.ios.infoPlist.ITSAppUsesNonExemptEncryption, false);
  const eas = JSON.parse(read('eas.json'));
  assert.ok(eas.build.production && eas.build.preview && eas.build.development);
  const icon = readFileSync(new URL('../assets/icon.png', import.meta.url));
  assert.equal(icon.readUInt32BE(16), 1024);
  assert.equal(icon.readUInt32BE(20), 1024);
});

test('the RLS helper function cannot be called through the API', () => {
  assert.match(read('supabase/schema.sql'), /revoke execute on function public\.rls_auto_enable\(\) from public, anon, authenticated/);
});

test('a toast re-renders only its host, not every app-data screen', () => {
  const data = read('src/context/AppDataContext.tsx');
  const value = data.slice(data.indexOf('const value = useMemo<AppDataContextValue>'), data.indexOf('return (\n    <AppDataContext.Provider'));
  assert.doesNotMatch(value, /^\s+toast,$/m);
  assert.match(read('src/app/(tabs)/_layout.tsx'), /useToastState\(\)/);
});
