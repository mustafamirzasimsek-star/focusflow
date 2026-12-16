import { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import { cancelAnimation, type SharedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { MOTION_SPRINGS } from '@/theme/motion';
import { dockProgressAtX, dockSelectionAtX, isDockDropInBounds } from './dockScrubGeometry';

const HOLD_MS = 240;
const HOLD_SLOP = 8;
const ARM_MOVEMENT = 9;
export function useDockScrub({
  track, width, height, tabWidth, gap, count, enabled, onCommit, onTap,
  pagerProgress, activeIndex, reducedMotion,
}: {
  track: React.RefObject<unknown>;
  width: SharedValue<number>;
  height: SharedValue<number>;
  tabWidth: SharedValue<number>;
  gap: number;
  count: number;
  enabled: boolean;
  onCommit: (target: number) => void;
  onTap: (target: number) => void;
  pagerProgress: SharedValue<number>;
  activeIndex: SharedValue<number>;
  reducedMotion: boolean;
}) {
  const previewIndex = useSharedValue(-1);
  const scrubbing = useSharedValue(false);
  const origin = useSharedValue(0);
  const moved = useSharedValue(false);

  const setPreview = useMemo(() => (x: number) => {
    'worklet';
    const w = tabWidth.get();
    if (w <= 0) return;

    if (!scrubbing.get()) {
      cancelAnimation(pagerProgress);
      scrubbing.set(true);
    }
    const index = dockSelectionAtX(x, w, gap, count, previewIndex.get());
    const pos = dockProgressAtX(x, w, gap, count);
    previewIndex.set(index);
    // Both the page track and the existing tile consume this same position.
    pagerProgress.set(reducedMotion ? index : pos);
  }, [count, gap, pagerProgress, previewIndex, reducedMotion, scrubbing, tabWidth]);

  const finish = useMemo(() => (candidate: number) => {
    'worklet';
    if (!scrubbing.get()) return -1;
    const previous = activeIndex.get();
    const target = candidate < 0 ? previous : candidate;
    activeIndex.set(target);
    pagerProgress.set(reducedMotion ? target : withSpring(target, {
      ...MOTION_SPRINGS.snappy,
      overshootClamping: true,
    }));
    scrubbing.set(false);
    previewIndex.set(-1);
    return target !== previous ? target : -1;
  }, [activeIndex, pagerProgress, previewIndex, reducedMotion, scrubbing]);

  const nativeGesture = useMemo(() => Gesture.Pan()
    .enabled(enabled)
    .activateAfterLongPress(HOLD_MS)
    .maxPointers(1)
    .shouldCancelWhenOutside(false)
    .onStart((event) => {
      origin.set(event.x);
      moved.set(false);
    })
    .onTouchesDown((event, manager) => {
      if (event.numberOfTouches > 1) manager.fail();
    })
    .onUpdate((event) => {
      if (Math.abs(event.x - origin.get()) >= ARM_MOVEMENT) moved.set(true);
      if (moved.get()) setPreview(event.x);
    })
    .onEnd((event, success) => {
      if (!success || !moved.get()) return;
      const validDrop = isDockDropInBounds(event.x, event.y, width.get(), height.get());
      if (validDrop) setPreview(event.x);
      const target = finish(validDrop ? previewIndex.get() : -1);
      if (target >= 0) scheduleOnRN(onCommit, target);
    })
    .onFinalize(() => {
      moved.set(false);
      finish(-1);
    }), [enabled, finish, height, moved, onCommit, origin, previewIndex, setPreview, width]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof HTMLElement === 'undefined') return;
    const element = track.current;
    if (!(element instanceof HTMLElement) || !enabled) return;

    let press: {
      id: number;
      startX: number;
      startY: number;
      x: number;
      y: number;
      left: number;
      top: number;
      startTab: Element | null;
      held: boolean;
      moved: boolean;
    } | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // The browser may synthesize a pointer click after a long touch. Keyboard
    // and assistive software generate click events with detail === 0.
    let suppressPointerClick = false;

    function reset(suppress = false) {
      clearTimeout(timer);
      finish(-1);
      suppressPointerClick ||= suppress;
      const id = press?.id;
      press = undefined;
      if (id !== undefined && element instanceof HTMLElement && element.hasPointerCapture(id)) {
        element.releasePointerCapture(id);
      }
    }

    function tabAt(x: number, y: number): Element | null {
      const tab = document.elementFromPoint(x, y)?.closest('[role="button"]');
      return tab && element instanceof HTMLElement && element.contains(tab) ? tab : null;
    }

    function pointerDown(event: PointerEvent) {
      if (press && event.pointerId !== press.id) {
        reset(true);
        return;
      }
      if (!event.isPrimary || !(element instanceof HTMLElement)) return;
      suppressPointerClick = false;
      if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
      const rect = element.getBoundingClientRect();

      press = {
        id: event.pointerId, startX: event.clientX, startY: event.clientY,
        x: event.clientX, y: event.clientY, left: rect.left, top: rect.top,
        startTab: tabAt(event.clientX, event.clientY), held: false, moved: false,
      };
      timer = setTimeout(() => {
        if (!press || !(element instanceof HTMLElement)) return;
        press.held = true;
        suppressPointerClick = true;
        element.setPointerCapture(press.id);
      }, HOLD_MS);
    }

    function pointerMove(event: PointerEvent) {
      if (!press || press.id !== event.pointerId || !(element instanceof HTMLElement)) return;
      press.x = event.clientX;
      press.y = event.clientY;
      const dx = Math.abs(press.x - press.startX);
      const dy = Math.abs(press.y - press.startY);
      if (!press.held) {
        if (dx > HOLD_SLOP || dy > HOLD_SLOP) reset(true);
        return;
      }
      if (dx >= ARM_MOVEMENT) press.moved = true;
      if (press.moved) setPreview(press.x - press.left);
    }

    function pointerUp(event: PointerEvent) {
      if (!press || press.id !== event.pointerId || !(element instanceof HTMLElement)) return;
      let index = -1;
      let target = -1;
      if (press.held && press.moved) {
        const x = event.clientX - press.left;
        const y = event.clientY - press.top;
        const validDrop = isDockDropInBounds(x, y, width.get(), height.get());
        if (validDrop) setPreview(x);
        target = finish(validDrop ? previewIndex.get() : -1);
      } else if (!press.held && press.startTab &&
        tabAt(event.clientX, event.clientY) === press.startTab &&
        Math.abs(event.clientX - press.startX) <= HOLD_SLOP &&
        Math.abs(event.clientY - press.startY) <= HOLD_SLOP) {
        // Some browsers omit the compatibility click after a preceding swipe.
        // Complete a short, stationary touch here; mouse and keyboard still click.
        index = Array.from(element.querySelectorAll('[role="button"]')).indexOf(press.startTab);
      }
      reset(true);
      if (target >= 0) onCommit(target);
      if (index >= 0 && index < count) onTap(index);
    }

    function pointerLoss(event: PointerEvent) {
      if (press?.id === event.pointerId) reset(true);
    }

    function interrupt() {
      if (press) reset(true);
    }

    function contextMenu(event: MouseEvent) {
      if (press) event.preventDefault();
    }

    function captureClick(event: MouseEvent) {
      if (!suppressPointerClick || event.detail === 0) return;
      suppressPointerClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }

    element.addEventListener('pointerdown', pointerDown);
    window.addEventListener('pointerdown', interruptSecondary);
    function interruptSecondary(event: PointerEvent) {
      if (press && event.pointerId !== press.id) reset(true);
    }
    window.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', pointerLoss);
    element.addEventListener('lostpointercapture', pointerLoss);
    element.addEventListener('contextmenu', contextMenu);
    element.addEventListener('click', captureClick, true);
    window.addEventListener('blur', interrupt);
    window.addEventListener('resize', interrupt);
    document.addEventListener('visibilitychange', interrupt);

    return () => {
      reset();
      element.removeEventListener('pointerdown', pointerDown);
      window.removeEventListener('pointerdown', interruptSecondary);
      window.removeEventListener('pointermove', pointerMove);
      window.removeEventListener('pointerup', pointerUp);
      window.removeEventListener('pointercancel', pointerLoss);
      element.removeEventListener('lostpointercapture', pointerLoss);
      element.removeEventListener('contextmenu', contextMenu);
      element.removeEventListener('click', captureClick, true);
      window.removeEventListener('blur', interrupt);
      window.removeEventListener('resize', interrupt);
      document.removeEventListener('visibilitychange', interrupt);
    };
  }, [count, enabled, finish, height, onCommit, onTap, previewIndex, setPreview, track, width]);

  return { nativeGesture, scrubbing };
}
