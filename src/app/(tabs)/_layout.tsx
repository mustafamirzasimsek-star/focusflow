import { usePathname, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type LayoutChangeEvent,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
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
  MOTION_DURATIONS,
  MOTION_SPRINGS,
  useMotionPreference,
} from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';
import TodoListScreen from './index';
import PomodoroScreen from './pomodoro';
import ProfileScreen from './profile';

const TAB_COUNT = 3;
const TAB_ROUTES = ['/(tabs)', '/(tabs)/pomodoro', '/(tabs)/profile'] as const;

function pathnameToTabIndex(pathname: string): number {
  if (pathname === '/pomodoro' || pathname.startsWith('/pomodoro')) return 1;
  if (pathname === '/profile' || pathname.startsWith('/profile')) return 2;
  return 0;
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
          withTiming(targetIndex, { duration: MOTION_DURATIONS.instant })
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
          if (width <= 0) return;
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
          const current = pagerProgress.get();
          let target = Math.round(current);

          if (event.velocityX < -420) {
            target = Math.min(TAB_COUNT - 1, startIdx + 1);
          } else if (event.velocityX > 420) {
            target = Math.max(0, startIdx - 1);
          }

          target = Math.max(0, Math.min(TAB_COUNT - 1, target));

          if (reducedMotion) {
            pagerProgress.set(
              withTiming(target, { duration: MOTION_DURATIONS.instant })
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
              withTiming(fallback, { duration: MOTION_DURATIONS.instant })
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
            <View style={[styles.pagePane, { width: pageWidth }]}>
              <TodoListScreen />
            </View>
            <View style={[styles.pagePane, { width: pageWidth }]}>
              <PomodoroScreen />
            </View>
            <View style={[styles.pagePane, { width: pageWidth }]}>
              <ProfileScreen />
            </View>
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
