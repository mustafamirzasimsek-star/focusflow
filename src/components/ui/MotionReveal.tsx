import React, { useEffect, useState, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { MOTION_DURATIONS, useMotionPreference } from '@/theme/motion';

/** Keep dialogs mounted through the exit, even on browsers where Modal has no native animation. */
export function useDialogMotion(open: boolean) {
  const { reducedMotion } = useMotionPreference();
  const [retained, setRetained] = useState(open);
  const progress = useSharedValue(reducedMotion ? Number(open) : 0);
  if (open && !retained) setRetained(true);
  if (reducedMotion && !open && retained) setRetained(false);

  useEffect(() => {
    if (reducedMotion) {
      progress.set(Number(open));
      return;
    }
    progress.set(withTiming(Number(open), {
      duration: open ? MOTION_DURATIONS.reveal : MOTION_DURATIONS.dismiss,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
    }, (finished) => {
      if (finished && !open) scheduleOnRN(setRetained, false);
    }));
  }, [open, progress, reducedMotion]);

  const scrim = useAnimatedStyle(() => ({ opacity: reducedMotion ? 1 : progress.get() }));
  const panel = useAnimatedStyle(() => {
    const value = reducedMotion ? 1 : progress.get();
    return {
      opacity: interpolate(value, [0, 1], [0.35, 1]),
      transform: [
        { translateY: interpolate(value, [0, 1], [22, 0]) },
        { scale: interpolate(value, [0, 1], [0.975, 1]) },
      ],
    };
  });
  return { mounted: open || (retained && !reducedMotion), panel, scrim };
}

/** Reveal a new content layer without disturbing surrounding layout or navigation. */
export function MotionReveal({ children, delay = 0, duration = MOTION_DURATIONS.reveal, travel = 10, style }: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  travel?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { reducedMotion } = useMotionPreference();
  const progress = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    progress.set(reducedMotion ? 1 : withTiming(1, {
      duration: duration + delay,
      easing: Easing.out(Easing.cubic),
    }));
  }, [delay, duration, progress, reducedMotion]);
  const motion = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 1 : interpolate(progress.get(), [0, 1], [0.55, 1]),
    transform: [{ translateY: reducedMotion ? 0 : travel * (1 - progress.get()) }],
  }));
  return <Animated.View style={[style, motion]}>{children}</Animated.View>;
}
