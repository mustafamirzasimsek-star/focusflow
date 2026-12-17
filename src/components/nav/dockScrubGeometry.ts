export const DOCK_DRAG_THRESHOLD = 9;

export function classifyDockMove(dx: number, dy: number, dragging: boolean) {
  'worklet';
  if (dragging || Math.abs(dx) >= DOCK_DRAG_THRESHOLD) return 'drag';
  return Math.abs(dy) >= DOCK_DRAG_THRESHOLD ? 'cancel' : 'tap';
}
const EDGE_HYSTERESIS = 6;

/** Vertical bounds guard the drop, not preview tracking after a drag starts. */
export function isDockDropInBounds(x: number, y: number, width: number, height: number) {
  'worklet';
  return width > 0 && height > 0 && x >= 0 && x <= width && y >= 0 && y <= height;
}

function rawDockProgress(x: number, tabWidth: number, gap: number) {
  'worklet';
  return (x - tabWidth / 2) / (tabWidth + gap);
}

export function dockProgressAtX(x: number, tabWidth: number, gap: number, count: number) {
  'worklet';
  return Math.max(0, Math.min(count - 1, rawDockProgress(x, tabWidth, gap)));
}

export function dockSelectionAtX(x: number, tabWidth: number, gap: number, count: number, current: number) {
  'worklet';
  const position = rawDockProgress(x, tabWidth, gap);
  const nearest = Math.max(0, Math.min(count - 1, Math.round(position)));
  if (current < 0 || nearest === current) return nearest;
  const margin = EDGE_HYSTERESIS / (tabWidth + gap);
  if (nearest > current && position < current + 0.5 + margin) return current;
  if (nearest < current && position > current - 0.5 - margin) return current;
  return nearest;
}
