import React, { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MOTION_DURATIONS, MOTION_SPRINGS, useMotionPreference } from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { PALETTES, type Palette, RADIUS } from '@/theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type BevelBoxVariant = 'raised' | 'inset' | 'flat' | 'elevated';

export interface BevelBoxProps {
  children: React.ReactNode;
  variant?: BevelBoxVariant;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  innerStyle?: StyleProp<ViewStyle>;
}

const SURFACE_TOKEN_KEYS = [
  'surface',
  'surfaceElevated',
  'surfaceSecondary',
  'bgSecondary',
  'surfaceAlt',
  'bg',
  'surfaceInteractive',
  'surfacePressed',
  'primarySoft',
] as const;

function resolveAnimatedColorPair(
  explicitColor: string | undefined,
  currentPalette: Palette,
  darkPalette: Palette,
  fallbackLight: string,
  fallbackDark: string
): [string, string] | null {
  if (!explicitColor) {
    return [fallbackLight, fallbackDark];
  }
  for (const key of SURFACE_TOKEN_KEYS) {
    if (explicitColor === currentPalette[key]) {
      return [PALETTES.klasik[key], darkPalette[key]];
    }
  }
  return null;
}

/**
 * Graphite Premium, Sıcak Fildişi ve Pro koleksiyon temaları için rafine donanım kapsayıcısı.
 * Desteklenen varyantlar: raised (varsayılan), inset, flat, elevated.
 */
export function BevelBox({
  children,
  variant = 'raised',
  backgroundColor,
  style,
  innerStyle,
}: BevelBoxProps) {
  const { palette, themeProgress } = useAppTheme();
  const darkPalette = palette.isDark ? palette : PALETTES.bios;

  const defaultLightBg =
    variant === 'elevated'
      ? PALETTES.klasik.surfaceElevated
      : variant === 'inset'
      ? PALETTES.klasik.bgSecondary
      : PALETTES.klasik.surface;
  const defaultDarkBg =
    variant === 'elevated'
      ? darkPalette.surfaceElevated
      : variant === 'inset'
      ? darkPalette.bgSecondary
      : darkPalette.surface;

  const bgPair = resolveAnimatedColorPair(
    backgroundColor,
    palette,
    darkPalette,
    defaultLightBg,
    defaultDarkBg
  );
  const bgLight = bgPair ? bgPair[0] : (backgroundColor ?? defaultLightBg);
  const bgDark = bgPair ? bgPair[1] : (backgroundColor ?? defaultDarkBg);
  const animateBg = bgPair !== null;

  const darkBorderSubtle = darkPalette.borderSubtle;
  const darkBevelLight = darkPalette.bevelLight;
  const darkBevelDark = darkPalette.bevelDark;

  const outerAnimatedStyle = useAnimatedStyle(() => {
    const t = themeProgress.get();
    return {
      borderColor: interpolateColor(
        t,
        [0, 1],
        [PALETTES.klasik.borderSubtle, darkBorderSubtle]
      ),
      backgroundColor: animateBg
        ? interpolateColor(t, [0, 1], [bgLight, bgDark])
        : bgLight,
    };
  }, [animateBg, bgDark, bgLight, darkBorderSubtle, themeProgress]);

  const innerAnimatedStyle = useAnimatedStyle(() => {
    if (variant === 'flat') {
      return {};
    }

    const t = themeProgress.get();
    const lightEdge = interpolateColor(
      t,
      [0, 1],
      [PALETTES.klasik.bevelLight, darkBevelLight]
    );

    if (variant === 'elevated') {
      return {
        borderTopColor: lightEdge,
      };
    }

    const darkEdge = interpolateColor(
      t,
      [0, 1],
      [PALETTES.klasik.bevelDark, darkBevelDark]
    );

    return variant === 'inset'
      ? {
          borderTopColor: darkEdge,
          borderBottomColor: lightEdge,
        }
      : {
          borderTopColor: lightEdge,
          borderBottomColor: darkEdge,
        };
  }, [darkBevelDark, darkBevelLight, themeProgress, variant]);

  const innerVariantStyle =
    variant === 'flat'
      ? styles.innerFlat
      : variant === 'elevated'
      ? styles.innerElevated
      : styles.innerSubtleBevel;

  return (
    <Animated.View style={[styles.outer, outerAnimatedStyle, style]}>
      <Animated.View style={[innerVariantStyle, innerAnimatedStyle, innerStyle]}>
        {children}
      </Animated.View>
    </Animated.View>
  );
}

export interface BevelButtonProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  variant?: 'raised' | 'flat' | 'elevated';
  backgroundColor?: string;
  pressedBackgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  active?: boolean;
}

/**
 * Basıldığında kontrollü derinlik ve tok yay animasyonuyla tamamen UI iş parçacığında
 * tepki veren hassas konsol tuşu.
 */
export function BevelButton({
  children,
  variant = 'raised',
  backgroundColor,
  pressedBackgroundColor,
  style,
  contentStyle,
  active = false,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: BevelButtonProps) {
  const { palette, themeProgress } = useAppTheme();
  const { reducedMotion } = useMotionPreference();
  const pressProgress = useSharedValue(0);
  const darkPalette = palette.isDark ? palette : PALETTES.bios;
  const darkBorderSubtle = darkPalette.borderSubtle;
  const darkBevelLight = darkPalette.bevelLight;
  const darkBevelDark = darkPalette.bevelDark;

  useEffect(() => {
    if (disabled) {
      pressProgress.set(0);
    }
  }, [disabled, pressProgress]);

  const isBrandPrimaryFill =
    backgroundColor === palette.brand.primary || backgroundColor === palette.primary;
  const isNeutralSurfaceFill =
    !backgroundColor ||
    backgroundColor === palette.surface ||
    backgroundColor === palette.surfaceElevated ||
    backgroundColor === palette.surfaceSecondary ||
    backgroundColor === palette.surfaceAlt ||
    backgroundColor === palette.bgSecondary;

  const defaultPressedBg = isBrandPrimaryFill
    ? palette.brand.primaryPressed
    : palette.surfacePressed;

  const restBg = active
    ? (pressedBackgroundColor ?? defaultPressedBg)
    : (backgroundColor ??
      (variant === 'elevated' ? palette.surfaceElevated : palette.surface));
  const activeBg = pressedBackgroundColor ?? defaultPressedBg;

  const canInterpolateBg =
    restBg !== activeBg && restBg !== 'transparent' && activeBg !== 'transparent';

  const brandBorderColor = palette.brand.primaryPressed;
  const brandTopEdge = palette.brand.primaryHover;
  const brandBottomEdge = palette.brand.primaryPressed;

  const outerAnimatedStyle = useAnimatedStyle(() => {
    const progress = pressProgress.get();
    const t = themeProgress.get();
    const scale = reducedMotion ? 1 : interpolate(progress, [0, 1], [1, 0.972]);
    const translateY = reducedMotion
      ? interpolate(progress, [0, 1], [0, 0.5])
      : interpolate(progress, [0, 1], [0, 1.25]);

    const resolvedBg = canInterpolateBg
      ? interpolateColor(progress, [0, 1], [restBg, activeBg])
      : progress > 0.35
      ? activeBg
      : restBg;

    const borderColor = isBrandPrimaryFill
      ? brandBorderColor
      : interpolateColor(
          t,
          [0, 1],
          [PALETTES.klasik.borderSubtle, darkBorderSubtle]
        );

    return {
      borderColor,
      backgroundColor: resolvedBg,
      opacity: reducedMotion ? interpolate(progress, [0, 1], [1, 0.86]) : 1,
      transform: [{ translateY }, { scale }],
    };
  }, [
    activeBg,
    brandBorderColor,
    canInterpolateBg,
    darkBorderSubtle,
    isBrandPrimaryFill,
    pressProgress,
    reducedMotion,
    restBg,
    themeProgress,
  ]);

  const innerAnimatedStyle = useAnimatedStyle(() => {
    if (variant === 'flat' || (!isNeutralSurfaceFill && !isBrandPrimaryFill)) {
      return {};
    }

    const isSunken = active || pressProgress.get() > 0.35;

    if (isBrandPrimaryFill) {
      return isSunken
        ? {
            borderTopColor: brandBottomEdge,
            borderBottomColor: brandTopEdge,
          }
        : {
            borderTopColor: brandTopEdge,
            borderBottomColor: brandBottomEdge,
          };
    }

    const t = themeProgress.get();
    const lightEdge = interpolateColor(
      t,
      [0, 1],
      [PALETTES.klasik.bevelLight, darkBevelLight]
    );

    if (variant === 'elevated') {
      return {
        borderTopColor: lightEdge,
      };
    }

    const darkEdge = interpolateColor(
      t,
      [0, 1],
      [PALETTES.klasik.bevelDark, darkBevelDark]
    );

    return isSunken
      ? {
          borderTopColor: darkEdge,
          borderBottomColor: lightEdge,
        }
      : {
          borderTopColor: lightEdge,
          borderBottomColor: darkEdge,
        };
  }, [
    active,
    brandBottomEdge,
    brandTopEdge,
    darkBevelDark,
    darkBevelLight,
    isBrandPrimaryFill,
    isNeutralSurfaceFill,
    pressProgress,
    themeProgress,
    variant,
  ]);

  const handlePressIn: PressableProps['onPressIn'] = (event) => {
    if (!disabled) {
      pressProgress.set(
        reducedMotion
          ? withTiming(1, { duration: MOTION_DURATIONS.instant })
          : withSpring(1, MOTION_SPRINGS.tactile)
      );
    }
    onPressIn?.(event);
  };

  const handlePressOut: PressableProps['onPressOut'] = (event) => {
    pressProgress.set(
      reducedMotion
        ? withTiming(0, { duration: MOTION_DURATIONS.instant })
        : withSpring(0, MOTION_SPRINGS.tactile)
    );
    onPressOut?.(event);
  };

  const innerVariantStyle =
    variant === 'flat' || (!isNeutralSurfaceFill && !isBrandPrimaryFill)
      ? styles.innerFlat
      : variant === 'elevated'
      ? styles.innerElevated
      : styles.innerSubtleBevel;

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.outer, outerAnimatedStyle, style]}
    >
      <Animated.View style={[innerVariantStyle, innerAnimatedStyle, contentStyle]}>
        {children}
      </Animated.View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  innerSubtleBevel: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderRadius: RADIUS.sm,
  },
  innerElevated: {
    borderTopWidth: 1,
    borderRadius: RADIUS.sm,
  },
  innerFlat: {
    borderRadius: RADIUS.sm,
  },
});
