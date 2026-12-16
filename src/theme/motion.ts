import type { WithSpringConfig } from 'react-native-reanimated';
import { useAppReducedMotion } from '@/theme/ThemeContext';

/**
 * Tema geçiş süresi (Fildişi Açık <-> Grafit Gece, milisaniye).
 */
export const THEME_TRANSITION_MS = 220;

/**
 * Butino Graphite Premium için sakin, hassas ve aşırı sıçramasız fiziksel yay (spring) profilleri.
 * Tüm etkileşimli animasyonlar bu ortak sözleşmeden beslenir.
 */
export const MOTION_SPRINGS = {
  tactile: { damping: 21, stiffness: 400, mass: 0.72 },
  snappy: { damping: 29, stiffness: 325, mass: 0.84 },
  gentle: { damping: 26, stiffness: 190, mass: 1 },
  sheet: { damping: 31, stiffness: 310, mass: 0.9 },
  cardReturn: { damping: 22, stiffness: 280, mass: 0.85 },
  swipeDismiss: { damping: 26, stiffness: 340, mass: 0.8 },
} as const satisfies Record<string, WithSpringConfig>;

export type MotionSpringKey = keyof typeof MOTION_SPRINGS;

/**
 * Zamanlama (timing) tabanlı mikro geçiş süreleri (milisaniye).
 */
export const MOTION_DURATIONS = {
  instant: 90,
  fast: 160,
  theme: THEME_TRANSITION_MS,
  normal: 240,
  slow: 360,
  pressIn: 65,
  pressOut: 150,
  reveal: 240,
  dismiss: 170,
} as const;

export type MotionDurationKey = keyof typeof MOTION_DURATIONS;

/**
 * Parmak takipli kaydırma ve alt çekmece (bottom sheet) eşikleri.
 */
export const GESTURE_THRESHOLDS = {
  swipeDistance: 84,
  swipeVelocity: 550,
  sheetCloseDistance: 110,
  sheetCloseVelocity: 650,
  rubberBandFactor: 0.28,
} as const;

export interface MotionPreference {
  reducedMotion: boolean;
}

/**
 * Butino uses smooth motion by default and can follow the device preference.
 */
export function useMotionPreference(): MotionPreference {
  const reducedMotion = useAppReducedMotion();
  return { reducedMotion };
}
