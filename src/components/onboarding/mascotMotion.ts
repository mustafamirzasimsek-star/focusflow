import { useEffect } from 'react';
import { cancelAnimation, Easing, Extrapolation, interpolate, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useMotionPreference } from '@/theme/motion';
import type { MascotId } from './mascotChoices';
import { mascotBlinkAt } from './mascotBlink';

const DURATIONS: Record<MascotId, number> = { buti: 3800, luma: 4450, miso: 4850, orbit: 5350 };
export function useMascotSignature(id: MascotId, active: boolean, size: number) {
  const { reducedMotion } = useMotionPreference();
  const enabled = active && !reducedMotion;
  const phase = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(phase);
    phase.set(0);
    if (enabled) phase.set(withRepeat(withTiming(1, { duration: DURATIONS[id], easing: Easing.linear }), -1, false));
    return () => cancelAnimation(phase);
  }, [enabled, id, phase]);
  const unit = Math.min(1.25, Math.max(0.5, size / 72));
  const spriteStyle = useAnimatedStyle(() => {
    const p = enabled ? phase.get() : 0;
    const wave = Math.sin(p * Math.PI * 2);
    const hop = interpolate(p, [0, 0.52, 0.61, 0.72, 1], [0, 0, -4, 0, 0], Extrapolation.CLAMP);
    return { transform: [{ translateY: (id === 'miso' ? hop : wave * (id === 'luma' ? 2.3 : 1.6)) * unit },
      { rotate: (id === 'miso' ? hop : wave * (id === 'luma' ? 1.7 : 1)) + 'deg' }] };
  });
  const accentStyle = useAnimatedStyle(() => {
    const p = enabled ? phase.get() : 0;
    const wave = Math.sin(p * Math.PI * 2);
    const twitch = interpolate(p, [0, 0.20, 0.26, 0.31, 0.36, 1], [0, 0, -7, 4, 0, 0], Extrapolation.CLAMP);
    const tilt = id === 'orbit' ? wave * 14 : id === 'miso' ? wave * 7 : twitch;
    return { transform: [{ rotate: tilt + 'deg' }] };
  });
  const at = id === 'buti' ? 0.68 : id === 'luma' ? 0.56 : id === 'miso' ? 0.76 : 0.43;
  const blink = useSharedValue(0);
  // The pose is steady for most of the cycle. Avoid setting SVG opacity
  // on every frame of the entire idle loop; only forward actual changes.
  useAnimatedReaction(
    () => mascotBlinkAt(enabled ? phase.get() : 0, at),
    (value, previous) => {
      if (value !== previous) blink.set(value);
    },
  );
  const opened = useAnimatedProps(() => ({ opacity: 1 - blink.get() }));
  const closed = useAnimatedProps(() => ({ opacity: blink.get() }));
  return { spriteStyle, accentStyle, opened, closed };
}
