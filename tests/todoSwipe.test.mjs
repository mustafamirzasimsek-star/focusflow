import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { resolveTodoSwipe } from '../src/utils/todoSwipe.ts';

test('an interrupted task swipe never commits, even past either threshold', () => {
  assert.equal(resolveTodoSwipe(false, 125, 84), null);
  assert.equal(resolveTodoSwipe(false, -125, 84), null);
});

test('task action is based on release distance, not flick speed or an earlier crossing', () => {
  for (const value of [0, 37, -37, 83, -83]) assert.equal(resolveTodoSwipe(true, value, 84), null);
  assert.equal(resolveTodoSwipe(true, 84, 84), 'complete');
  assert.equal(resolveTodoSwipe(true, -84, 84), 'delete');
});

test('task card passes recognition success to the release resolver and restores canceled pans', () => {
  const card = readFileSync(new URL('../src/components/todo/TodoItemCard.tsx', import.meta.url), 'utf8');
  assert.match(card, /\.onEnd\(\(event, success\)[\s\S]*?if \(!success \|\| isCommittingDelete\.get\(\) === 1\) return;[\s\S]*?resolveTodoSwipe\(success, tx,/);
  assert.match(card, /\.onFinalize\(\(_event, success\)[\s\S]*?withSpring\(0/);
});

test('cancelled screen pager pans cannot change the route or selected tab', () => {
  const layout = readFileSync(new URL('../src/app/(tabs)/_layout.tsx', import.meta.url), 'utf8');
  assert.match(layout, /\.onEnd\(\(event, success\)[\s\S]*?if \(!success \|\| !dragCaptured\.get\(\)\) return;[\s\S]*?scheduleOnRN\(commitTabIndex/);
  assert.match(layout, /\.onFinalize\(\(_event, success\)[\s\S]*?if \(!hadDrag \|\| success\) return;[\s\S]*?const target = activeIndexSV\.get\(\)/);
});

test('shared raised actions are announced as buttons unless callers override the role', () => {
  const button = readFileSync(new URL('../src/components/ui/BevelBox.tsx', import.meta.url), 'utf8');
  assert.match(button, /<AnimatedPressable\s+accessibilityRole="button"\s+\{\.\.\.rest\}/);
});
