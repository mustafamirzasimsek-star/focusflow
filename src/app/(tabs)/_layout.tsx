import { usePathname, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  type ViewProps,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { SettingsModal } from '@/components/hud/SettingsModal';
import { ConsoleTabBar } from '@/components/nav/ConsoleTabBar';
import { SaveToast } from '@/components/ui/SaveToast';
import { useAppData } from '@/context/AppDataContext';
import {
  GESTURE_THRESHOLDS,
  MOTION_SPRINGS,
  useMotionPreference,
} from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { clampPage, finishPageDrag, isRemotePageJump } from '@/utils/pagerMotion';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';
import CountdownScreen from './countdown';
import TodoListScreen from './index';
import PomodoroScreen from './pomodoro';
import ProfileScreen from './profile';

const TAB_ROUTES = ['/(tabs)', '/(tabs)/pomodoro', '/(tabs)/countdown', '/(tabs)/profile'] as const;
const TAB_COUNT = TAB_ROUTES.length;

function pathnameToTabIndex(pathname: string): number {
  if (pathname === '/pomodoro' || pathname.startsWith('/pomodoro')) return 1;
  if (pathname === '/countdown') return 2;
  if (pathname === '/profile') return 3;
  return 0;
}

function MotionPane({ index, width, progress, bridge, active, children }: {
  index: number;
  width: number;
  progress: SharedValue<number>;
  bridge: SharedValue<number>;
  active: boolean;
  children: ViewProps['children'];
}) {
  const { reducedMotion } = useMotionPreference();
  const pane = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof HTMLElement === 'undefined') return;
    const element: unknown = pane.current;
    if (element instanceof HTMLElement) element.toggleAttribute('inert', !active);
  }, [active]);
  const motion = useAnimatedStyle(() => {
    const offset = Math.min(1, Math.abs(index - progress.get()));
    const arrival = bridge.get();
    return {
      opacity: reducedMotion ? 1 : arrival * interpolate(offset, [0, 1], [1, 0.82], Extrapolation.CLAMP),
      transform: [
        { translateY: reducedMotion ? 0 : (1 - arrival) * 11 + offset * 7 },
        { scale: reducedMotion ? 1 : 1 - offset * 0.022 },
      ],
    };
  });
  return (
    <View
      ref={pane}
      testID={`tab-pane-${index}`}
      style={[styles.pagePane, { width }]}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      aria-hidden={!active}
      pointerEvents={active ? 'auto' : 'none'}
    >
      <Animated.View style={[styles.paneSurface, motion]}>{children}</Animated.View>
    </View>
  );
}

export default function TabsLayout() {
  const { palette, settings } = useAppTheme();
  const { reducedMotion } = useMotionPreference();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();

  const {
    toast,
    undoLastDelete,
    settingsOpen,
    closeSettings,
    stats,
    clearCompleted,
  } = useAppData();

  const routeIndex = pathnameToTabIndex(pathname);
  const [pageWidth, setPageWidth] = useState(windowWidth);

  const pageWidthSV = useSharedValue(windowWidth);
  const pagerProgress = useSharedValue(routeIndex);
  const activeIndexSV = useSharedValue(routeIndex);
  const bridge = useSharedValue(1);
  const dragStartProgress = useSharedValue(routeIndex);
  const dragOrigin = useSharedValue(routeIndex);
  const dragCaptured = useSharedValue(false);
  const touchOffset = useSharedValue(0);
  const pending = useSharedValue<{ target: number; superseded: number[] } | null>(null);

  const animateToIndex = useCallback((target: number) => {
    const from = pagerProgress.get();
    activeIndexSV.set(target);
    cancelAnimation(bridge);
    if (reducedMotion || isRemotePageJump(from, target)) {
      cancelAnimation(pagerProgress);
      bridge.set(reducedMotion ? 1 : 0.67);
      pagerProgress.set(target);
      if (!reducedMotion) bridge.set(withTiming(1, { duration: 205, easing: Easing.out(Easing.cubic) }));
    } else {
      bridge.set(1);
      pagerProgress.set(withSpring(target, MOTION_SPRINGS.snappy));
    }
  }, [activeIndexSV, bridge, pagerProgress, reducedMotion]);

  useEffect(() => {
    const latest = pending.get();
    if (latest?.target === routeIndex) {
      pending.set(null);
      return; // This is an acknowledgement, not another animation.
    }
    if (latest?.superseded.includes(routeIndex)) return;
    pending.set(null);
    if (activeIndexSV.get() !== routeIndex) animateToIndex(routeIndex);
  }, [activeIndexSV, animateToIndex, pending, routeIndex]);

  const commitTabIndex = useCallback((target: number, gesture: boolean) => {
    // The gesture already started settling on the UI thread. A newer dock tap wins.
    if (gesture && activeIndexSV.get() !== target) return;
    if (!gesture && activeIndexSV.get() === target && !pending.get()) return;
    if (!gesture) animateToIndex(target);
    if (gesture && target !== routeIndex) {
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
    }
    const previous = pending.get();
    if (routeIndex === target && !previous) return;
    const superseded = new Set(previous?.superseded);
    if (previous && previous.target !== target) superseded.add(previous.target);
    superseded.delete(target);
    pending.set({ target, superseded: [...superseded] });
    router.navigate(TAB_ROUTES[target]);
    if (routeIndex === target) pending.set(null);
  }, [activeIndexSV, animateToIndex, pending, routeIndex, router, settings.hapticsEnabled, settings.soundEnabled]);

  const handleSelectIndex = useCallback((index: number) => commitTabIndex(index, false), [commitTabIndex]);

  const handleHostLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextWidth = event.nativeEvent.layout.width;
      if (nextWidth > 0) {
        setPageWidth(nextWidth);
        pageWidthSV.set(nextWidth);
      }
    },
    [pageWidthSV]
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-20, 20])
        .failOffsetY([-14, 14])
        .onStart((event) => {
          cancelAnimation(pagerProgress);
          cancelAnimation(bridge);
          bridge.set(1);
          dragCaptured.set(true);
          dragStartProgress.set(pagerProgress.get());
          dragOrigin.set(activeIndexSV.get());
          touchOffset.set(event.translationX);
        })
        .onUpdate((event) => {
          const width = pageWidthSV.get();
          if (width <= 0 || reducedMotion) return;
          const raw = dragStartProgress.get() - (event.translationX - touchOffset.get()) / width;
          const edge = clampPage(raw, TAB_COUNT - 1);
          pagerProgress.set(edge + (raw - edge) * GESTURE_THRESHOLDS.rubberBandFactor);
        })
        .onEnd((event) => {
          const width = pageWidthSV.get();
          const origin = dragOrigin.get();
          const position = reducedMotion && width > 0
            ? dragStartProgress.get() - event.translationX / width
            : pagerProgress.get();
          const target = finishPageDrag(origin, position, event.velocityX, TAB_COUNT - 1);
          const routeChanged = target !== activeIndexSV.get();
          activeIndexSV.set(target);
          const velocity = width > 0 ? Math.max(-4.5, Math.min(4.5, -event.velocityX / width)) : 0;
          pagerProgress.set(reducedMotion ? target : withSpring(target, { ...MOTION_SPRINGS.snappy, velocity }));
          if (routeChanged) scheduleOnRN(commitTabIndex, target, true);
        })
        .onFinalize((_event, success) => {
          const hadDrag = dragCaptured.get();
          dragCaptured.set(false);
          if (!hadDrag || success) return;
          const target = activeIndexSV.get();
          pagerProgress.set(reducedMotion ? target : withSpring(target, MOTION_SPRINGS.snappy));
        }),
    [activeIndexSV, bridge, commitTabIndex, dragCaptured, dragOrigin, dragStartProgress, pageWidthSV, pagerProgress, reducedMotion, touchOffset]
  );

  const trackAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -pagerProgress.get() * pageWidthSV.get() }],
  }));

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <View style={styles.tabsHost} onLayout={handleHostLayout}>
        <GestureDetector gesture={panGesture}>
          <Animated.View
            style={[
              styles.pagerTrack,
              { width: pageWidth * TAB_COUNT },
              trackAnimatedStyle,
            ]}
          >
            <MotionPane index={0} width={pageWidth} progress={pagerProgress} bridge={bridge} active={routeIndex === 0}>
              <TodoListScreen />
            </MotionPane>
            <MotionPane index={1} width={pageWidth} progress={pagerProgress} bridge={bridge} active={routeIndex === 1}>
              <PomodoroScreen />
            </MotionPane>
            <MotionPane index={2} width={pageWidth} progress={pagerProgress} bridge={bridge} active={routeIndex === 2}>
              <CountdownScreen isActive={routeIndex === 2} />
            </MotionPane>
            <MotionPane index={3} width={pageWidth} progress={pagerProgress} bridge={bridge} active={routeIndex === 3}>
              <ProfileScreen />
            </MotionPane>
          </Animated.View>
        </GestureDetector>

        <View pointerEvents="box-none" style={styles.toastLayer}>
          <SaveToast
            toast={toast}
            onUndo={undoLastDelete}
            hasFab={routeIndex === 0}
          />
        </View>
      </View>

      <ConsoleTabBar
        activeIndex={routeIndex}
        onSelectIndex={handleSelectIndex}
        pagerProgress={pagerProgress}
        insets={insets}
      />

      <SettingsModal
        visible={settingsOpen}
        stats={stats}
        onClose={closeSettings}
        onClearCompleted={clearCompleted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabsHost: {
    flex: 1,
    position: 'relative',
    // Web clipping must not create a scroll container. Focusing a moving pane
    // would otherwise scroll the host horizontally and leave it offset.
    overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden',
  },
  pagerTrack: {
    flex: 1,
    flexDirection: 'row',
  },
  paneSurface: { flex: 1 },
  pagePane: {
    height: '100%',
    overflow: 'hidden',
  },
  toastLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 8,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    zIndex: 40,
  },
});
