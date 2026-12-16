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
