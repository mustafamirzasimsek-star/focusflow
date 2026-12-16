import { ultraSurface } from '@/theme/ultraMaterial';
import React, { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { UltraRole } from '@/theme/ultraMaterial';
import { useAppTheme } from '@/theme/ThemeContext';
import { MOTION_DURATIONS, useMotionPreference } from '@/theme/motion';

/** Keep dialogs mounted through the exit, even on browsers where Modal has no native animation. */
export function useDialogMotion(open: boolean, treatment: 'standard' | 'settings' = 'standard') {
  const { reducedMotion } = useMotionPreference();
  const [retained, setRetained] = useState(open);
  const progress = useSharedValue(reducedMotion ? Number(open) : 0);
  const settingsTreatment = treatment === 'settings';
  const version = useRef(0);
  const finishExit = useCallback((generation: number) => {
    if (version.current === generation) setRetained(false);
  }, []);
  if (open && !retained) setRetained(true);
  if (reducedMotion && !open && retained) setRetained(false);

  useEffect(() => {
    const generation = ++version.current;
    cancelAnimation(progress);
    if (reducedMotion) {
      progress.set(Number(open));
      return;
    }
    progress.set(withTiming(Number(open), {
      duration: open ? (settingsTreatment ? 310 : MOTION_DURATIONS.reveal)
        : (settingsTreatment ? 214 : MOTION_DURATIONS.dismiss),
      easing: settingsTreatment
        ? (open ? Easing.bezier(0.23, 0.68, 0.29, 1) : Easing.bezier(0.35, 0.06, 0.72, 1))
        : (open ? Easing.bezier(0.22, 1, 0.36, 1) : Easing.bezier(0.4, 0, 1, 1)),
      reduceMotion: ReduceMotion.Never,
    }, (finished) => {
      if (finished && !open) scheduleOnRN(finishExit, generation);
    }));
  }, [finishExit, open, progress, reducedMotion, settingsTreatment]);

  const scrim = useAnimatedStyle(() => ({ opacity: reducedMotion ? 1 : progress.get() }));
  const panel = useAnimatedStyle(() => {
    const value = reducedMotion ? 1 : progress.get();
    return {
      opacity: settingsTreatment ? interpolate(value, [0, 0.55, 1], [0, 0.83, 1]) : interpolate(value, [0, 1], [0.45, 1]),
      transform: [
        { translateY: interpolate(value, [0, 1], [settingsTreatment ? 25 : 18, 0]) },
        { scale: interpolate(value, [0, 1], [settingsTreatment ? 0.977 : 0.986, 1]) },
      ],
    };
  });
  return { mounted: open || (retained && !reducedMotion), panel, scrim, reducedMotion };
}

/** Reveal a new content layer without disturbing surrounding layout or navigation. */
export function MotionReveal({ children, delay = 0, duration = MOTION_DURATIONS.reveal, travel = 10, style, ultraRole }: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  travel?: number;
  style?: StyleProp<ViewStyle>;
  ultraRole?: UltraRole;
}) {
  const { reducedMotion } = useMotionPreference();
  const { palette } = useAppTheme();
  const progress = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    cancelAnimation(progress);
    if (reducedMotion) {
      progress.set(1);
      return;
    }
    progress.set(0);
    const reveal = withTiming(1, { duration, easing: Easing.out(Easing.cubic) });
    progress.set(delay > 0 ? withDelay(delay, reveal) : reveal);
    return () => cancelAnimation(progress);
  }, [delay, duration, progress, reducedMotion]);
  const motion = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 1 : interpolate(progress.get(), [0, 1], [0.55, 1]),
    transform: [{ translateY: reducedMotion ? 0 : travel * (1 - progress.get()) }],
  }));
  return <Animated.View {...(ultraRole ? ultraSurface(palette.mode, ultraRole) : {})} style={[style, motion]}>{children}</Animated.View>;
}
