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

function MotionPane({ index, width, progress, active, children }: {
  index: number;
  width: number;
  progress: SharedValue<number>;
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
    return {
      opacity: reducedMotion ? 1 : interpolate(offset, [0, 1], [1, 0.8], Extrapolation.CLAMP),
      transform: [
        { translateY: reducedMotion ? 0 : offset * 9 },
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
  const dragStartProgress = useSharedValue(routeIndex);

  const animateToIndex = useCallback(
    (targetIndex: number) => {
      if (reducedMotion) {
        pagerProgress.set(
          withTiming(targetIndex, { duration: 0 })
        );
        return;
      }
      pagerProgress.set(withSpring(targetIndex, MOTION_SPRINGS.snappy));
    },
    [pagerProgress, reducedMotion]
  );

  // Dış navigasyonlar (ör. görev kartından Odak ekranına geçiş) ile senkron kalır
  useEffect(() => {
    activeIndexSV.set(routeIndex);
    animateToIndex(routeIndex);
  }, [activeIndexSV, animateToIndex, routeIndex]);

  const commitTabIndex = useCallback(
    (targetIndex: number, playFeedback: boolean) => {
      const clamped = Math.max(0, Math.min(TAB_COUNT - 1, targetIndex));
      if (playFeedback && clamped !== routeIndex) {
        void triggerSelectHaptic(settings.hapticsEnabled);
        void playSoundEffect('click', settings.soundEnabled);
      }
      activeIndexSV.set(clamped);
      animateToIndex(clamped);
      if (routeIndex !== clamped) {
        router.navigate(TAB_ROUTES[clamped]);
      }
    },
    [
      activeIndexSV,
      animateToIndex,
      routeIndex,
      router,
      settings.hapticsEnabled,
      settings.soundEnabled,
    ]
  );

  const handleSelectIndex = useCallback(
    (index: number) => {
      commitTabIndex(index, false);
    },
    [commitTabIndex]
  );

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
        .onStart(() => {
          dragStartProgress.set(pagerProgress.get());
        })
        .onUpdate((event) => {
          const width = pageWidthSV.get();
          if (width <= 0 || reducedMotion) return;
          const raw = dragStartProgress.get() - event.translationX / width;
          if (raw < 0) {
            pagerProgress.set(raw * GESTURE_THRESHOLDS.rubberBandFactor);
          } else if (raw > TAB_COUNT - 1) {
            const overflow = raw - (TAB_COUNT - 1);
            pagerProgress.set(
              TAB_COUNT - 1 + overflow * GESTURE_THRESHOLDS.rubberBandFactor
            );
          } else {
            pagerProgress.set(raw);
          }
        })
        .onEnd((event) => {
          const startIdx = Math.round(dragStartProgress.get());
          const current = reducedMotion && pageWidthSV.get() > 0
            ? dragStartProgress.get() - event.translationX / pageWidthSV.get()
            : pagerProgress.get();
          let target = Math.round(current);

          if (event.velocityX < -420) {
            target = Math.min(TAB_COUNT - 1, startIdx + 1);
          } else if (event.velocityX > 420) {
            target = Math.max(0, startIdx - 1);
          }

          target = Math.max(0, Math.min(TAB_COUNT - 1, target));

          if (reducedMotion) {
            pagerProgress.set(
              withTiming(target, { duration: 0 })
            );
          } else {
            pagerProgress.set(
              withSpring(target, {
                ...MOTION_SPRINGS.snappy,
                velocity:
                  pageWidthSV.get() > 0
                    ? -event.velocityX / pageWidthSV.get()
                    : 0,
              })
            );
          }

          if (target !== activeIndexSV.get()) {
            scheduleOnRN(commitTabIndex, target, true);
          }
        })
        .onFinalize((_event, success) => {
          if (success) return;
          const fallback = activeIndexSV.get();
          if (reducedMotion) {
            pagerProgress.set(
              withTiming(fallback, { duration: 0 })
            );
          } else {
            pagerProgress.set(withSpring(fallback, MOTION_SPRINGS.snappy));
          }
        }),
    [
      activeIndexSV,
      commitTabIndex,
      dragStartProgress,
      pageWidthSV,
      pagerProgress,
      reducedMotion,
    ]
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
            <MotionPane index={0} width={pageWidth} progress={pagerProgress} active={routeIndex === 0}>
              <TodoListScreen />
            </MotionPane>
            <MotionPane index={1} width={pageWidth} progress={pagerProgress} active={routeIndex === 1}>
              <PomodoroScreen />
            </MotionPane>
            <MotionPane index={2} width={pageWidth} progress={pagerProgress} active={routeIndex === 2}>
              <CountdownScreen isActive={routeIndex === 2} />
            </MotionPane>
            <MotionPane index={3} width={pageWidth} progress={pagerProgress} active={routeIndex === 3}>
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
    overflow: 'hidden',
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
