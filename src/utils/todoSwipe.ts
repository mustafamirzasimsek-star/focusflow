/** A fast flick may animate the card, but cannot commit below the visible threshold. */
export function resolveTodoSwipe(
  success: boolean,
  distance: number,
  threshold: number,
): 'complete' | 'delete' | null {
  'worklet';
  if (!success || !Number.isFinite(distance) || !(threshold > 0)) return null;
  if (distance >= threshold) return 'complete';
  if (distance <= -threshold) return 'delete';
  return null;
}
