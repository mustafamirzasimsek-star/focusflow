export function clampPage(value: number, last: number) {
  'worklet';
  return Math.max(0, Math.min(last, value));
}

/** A drag commits at most one tab, even on a very narrow screen or a fast fling. */
export function finishPageDrag(start: number, visual: number, velocityX: number, last: number) {
  'worklet';
  const origin = clampPage(Math.round(start), last);
  const preferred = velocityX < -420 ? origin + 1 : velocityX > 420 ? origin - 1 : Math.round(visual);
  return clampPage(Math.max(origin - 1, Math.min(origin + 1, preferred)), last);
}

export function isRemotePageJump(from: number, to: number) {
  'worklet';
  return Math.abs(to - from) > 1.36;
}
