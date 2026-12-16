export const GLASS_SCROLL_QUIET_MS = 150;
export const GLASS_SETTLE_MS = 300;
export const GLASS_DRAG_THRESHOLD = 5;

export function extendGlassDeadline(previous: number, now: number, grace: number) {
  return Math.max(previous, now + grace);
}

export function beginsGlassDrag(x: number, y: number, startX: number, startY: number) {
  return Math.max(Math.abs(x - startX), Math.abs(y - startY)) >= GLASS_DRAG_THRESHOLD;
}

const appSurface = '#root, [data-testid="crystal-settings"], [data-testid="crystal-sheet"]';
const instant = [
  '[data-testid="crystal-dock"]',
  '[data-testid="crystal-task-header"] [role="button"]',
  '[data-testid="crystal-fab"]',
  '[data-testid="crystal-settings"] [role="button"]',
  '[data-testid="crystal-settings"] [role="radio"]',
  '[data-testid="crystal-sheet"] [role="button"]',
].join(',');

/** Use a lighter glass pass while the page, dock or overlay is moving. No React state or layout reads. */
export function bindGlassMotionBudget() {
  const root = document.documentElement;
  let deadline = 0;
  let timer = 0;
  let origin: { id: number; x: number; y: number; drag: boolean } | undefined;
  const clear = () => {
    window.clearTimeout(timer);
    timer = 0;
    deadline = 0;
    origin = undefined;
    delete root.dataset.butinoGlassMotion;
  };
  const settle = () => {
    const pending = deadline - performance.now();
    if (pending > 1) {
      timer = window.setTimeout(settle, pending);
      return;
    }
    timer = 0;
    deadline = 0;
    delete root.dataset.butinoGlassMotion;
  };
  const budget = (grace: number) => {
    if (document.hidden) return;
    deadline = extendGlassDeadline(deadline, performance.now(), grace);
    if (!timer) {
      root.dataset.butinoGlassMotion = 'moving';
      timer = window.setTimeout(settle, grace);
    }
  };
  const matches = (target: EventTarget | null, selector: string) =>
    target instanceof Element && target.closest(selector) !== null;
  const scroll = (e: Event) => {
    if (e.target === document || matches(e.target, appSurface)) budget(GLASS_SCROLL_QUIET_MS);
  };
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || !matches(e.target, appSurface)) return;
    origin = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
    if (matches(e.target, instant)) budget(GLASS_SETTLE_MS);
  };
  const move = (e: PointerEvent) => {
    if (!origin || origin.id !== e.pointerId) return;
    if (!origin.drag) origin.drag = beginsGlassDrag(e.clientX, e.clientY, origin.x, origin.y);
    if (origin.drag) budget(GLASS_SCROLL_QUIET_MS);
  };
  const lift = (e: PointerEvent) => {
    if (origin?.id !== e.pointerId) return;
    if (origin.drag) budget(GLASS_SETTLE_MS);
    origin = undefined;
  };
  const click = (e: MouseEvent) => {
    if (matches(e.target, instant)) budget(GLASS_SETTLE_MS);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && document.querySelector('[data-testid="crystal-settings"], [data-testid="crystal-sheet"]')) {
      budget(GLASS_SETTLE_MS);
    }
  };
  const visibility = () => { if (document.hidden) clear(); };
  const options = { passive: true, capture: true } as const;
  document.addEventListener('scroll', scroll, options);
  document.addEventListener('wheel', scroll, options);
  document.addEventListener('pointerdown', down, options);
  document.addEventListener('pointermove', move, options);
  document.addEventListener('pointerup', lift, options);
  document.addEventListener('pointercancel', lift, options);
  document.addEventListener('click', click, options);
  document.addEventListener('keydown', key, options);
  document.addEventListener('visibilitychange', visibility);
  return () => {
    clear();
    document.removeEventListener('scroll', scroll, options);
    document.removeEventListener('wheel', scroll, options);
    document.removeEventListener('pointerdown', down, options);
    document.removeEventListener('pointermove', move, options);
    document.removeEventListener('pointerup', lift, options);
    document.removeEventListener('pointercancel', lift, options);
    document.removeEventListener('click', click, options);
    document.removeEventListener('keydown', key, options);
    document.removeEventListener('visibilitychange', visibility);
  };
}
