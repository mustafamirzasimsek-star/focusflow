import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useAppTheme } from '@/theme/ThemeContext';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface BevelBoxProps {
  children: React.ReactNode;
  variant?: 'raised' | 'inset';
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  innerStyle?: StyleProp<ViewStyle>;
}

/**
 * PS1 dönemi 32-bit konsol pencerelerinin karakteristik 2px kabartmalı kenarlık kutusu.
 */
export function BevelBox({
  children,
  variant = 'raised',
  backgroundColor,
  style,
  innerStyle,
}: BevelBoxProps) {
  const { palette } = useAppTheme();

  const topLeft = variant === 'raised' ? palette.bevelLight : palette.bevelDark;
  const bottomRight = variant === 'raised' ? palette.bevelDark : palette.bevelLight;

  return (
    <View
      style={[
        styles.outer,
        {
          borderColor: palette.bevelOutline,
          backgroundColor: backgroundColor ?? palette.surface,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.inner,
          {
            borderTopColor: topLeft,
            borderLeftColor: topLeft,
            borderBottomColor: bottomRight,
            borderRightColor: bottomRight,
          },
          innerStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

interface BevelButtonProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  backgroundColor?: string;
  pressedBackgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  active?: boolean;
}

/**
 * Basıldığında kabartması içeri göçen ve yay animasyonuyla tepki veren PS1 butonu.
 */
export function BevelButton({
  children,
  backgroundColor,
  pressedBackgroundColor,
  style,
  contentStyle,
  active = false,
  onPressIn,
  onPressOut,
  ...rest
}: BevelButtonProps) {
  const { palette } = useAppTheme();
  const [isPressed, setIsPressed] = useState(false);
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withSpring(isPressed ? 0.96 : 1, {
      damping: isPressed ? 18 : 16,
      stiffness: isPressed ? 360 : 320,
    });
  }, [isPressed, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const sunken = isPressed || active;
  const topLeft = sunken ? palette.bevelDark : palette.bevelLight;
  const bottomRight = sunken ? palette.bevelLight : palette.bevelDark;
  const resolvedBg = sunken
    ? pressedBackgroundColor ?? palette.surfacePressed
    : backgroundColor ?? palette.surface;

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        setIsPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setIsPressed(false);
        onPressOut?.(e);
      }}
      style={[
        animatedStyle,
        styles.outer,
        {
          borderColor: palette.bevelOutline,
          backgroundColor: resolvedBg,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.inner,
          {
            borderTopColor: topLeft,
            borderLeftColor: topLeft,
            borderBottomColor: bottomRight,
            borderRightColor: bottomRight,
          },
          contentStyle,
        ]}
      >
        {children}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: 1.5,
  },
  inner: {
    borderWidth: 2,
  },
});
