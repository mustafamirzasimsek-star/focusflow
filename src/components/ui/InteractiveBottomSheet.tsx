import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { ClosePixelIcon } from '@/components/icons/RetroIcons';
import {
  GESTURE_THRESHOLDS,
  MOTION_DURATIONS,
  MOTION_SPRINGS,
  useMotionPreference,
} from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, RADIUS, SPACING, THEME_SHADOWS } from '@/theme/tokens';
import { triggerSelectHaptic } from '@/utils/haptics';

const UPWARD_RUBBER_BAND = 0.25;
const MAX_UPWARD_PULL = -40;
const BOTTOM_SKIRT_HEIGHT = 48;
const DEFAULT_SHEET_HEIGHT = 440;

export interface InteractiveBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  headerIcon?: React.ReactNode;
  maxWidth?: number;
  maxHeightRatio?: number;
  accessibilityLabel?: string;
  children: React.ReactNode;
}

/**
 * Parmak hareketini 1:1 UI thread üzerinde takip eden Grafit Premium alt çekmece (bottom sheet).
 * Yükseltilmiş yüzey katmanı (surfaceElevated), ince kenar çizgisi (borderSubtle),
 * yukarı çekmede kauçuk direnci ve hız + mesafe bazlı kapanış fiziği sunar.
 */
export function InteractiveBottomSheet({
  visible,
  onClose,
  title,
  headerIcon,
  maxWidth = 480,
  maxHeightRatio = 0.88,
  accessibilityLabel,
  children,
}: InteractiveBottomSheetProps) {
  const { palette, settings } = useAppTheme();
  const { reducedMotion } = useMotionPreference();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) {
    setMounted(true);
  }

  const initialOffscreenY = Math.max(Math.round(windowHeight * 0.62), DEFAULT_SHEET_HEIGHT);
  const translateY = useSharedValue(initialOffscreenY);
  const backdropProgress = useSharedValue(0);
  const sheetHeight = useSharedValue(DEFAULT_SHEET_HEIGHT);
  const passedThreshold = useSharedValue(0);
  const isDismissing = useSharedValue(0);
  const didPanActivate = useSharedValue(0);
  const lifecycleToken = useSharedValue(0);

  const fireThresholdTick = useCallback(() => {
    void triggerSelectHaptic(settings.hapticsEnabled);
  }, [settings.hapticsEnabled]);

  const finishCloseIfCurrent = useCallback(
    (token: number, notifyParent: boolean) => {
      if (token !== lifecycleToken.get()) return;
      isDismissing.set(0);
      passedThreshold.set(0);
      setMounted(false);
      if (notifyParent) {
        onClose();
      }
    },
    [isDismissing, lifecycleToken, onClose, passedThreshold]
  );

  const finishGestureDismiss = useCallback(
    (token: number) => {
      finishCloseIfCurrent(token, true);
    },
    [finishCloseIfCurrent]
  );

  const animateClosed = useCallback(
    (notifyParent: boolean) => {
      if (isDismissing.get() === 1) return;
      isDismissing.set(1);
      const token = lifecycleToken.get();
      const targetY = Math.max(sheetHeight.get() + BOTTOM_SKIRT_HEIGHT, DEFAULT_SHEET_HEIGHT);

      cancelAnimation(translateY);
      cancelAnimation(backdropProgress);

      backdropProgress.set(
        withTiming(0, {
          duration: reducedMotion ? MOTION_DURATIONS.instant : MOTION_DURATIONS.fast,
        })
      );

      if (reducedMotion) {
        translateY.set(
          withTiming(
            targetY,
            { duration: MOTION_DURATIONS.instant, easing: Easing.out(Easing.quad) },
            (finished) => {
              if (finished) {
                scheduleOnRN(finishCloseIfCurrent, token, notifyParent);
              }
            }
          )
        );
      } else {
        translateY.set(
          withTiming(
            targetY,
            { duration: MOTION_DURATIONS.fast + 30, easing: Easing.out(Easing.cubic) },
            (finished) => {
              if (finished) {
                scheduleOnRN(finishCloseIfCurrent, token, notifyParent);
              }
            }
          )
        );
      }
    },
    [
      backdropProgress,
      finishCloseIfCurrent,
      isDismissing,
      lifecycleToken,
      reducedMotion,
      sheetHeight,
      translateY,
    ]
  );

  const requestClose = useCallback(() => {
    animateClosed(true);
  }, [animateClosed]);

  useEffect(() => {
    if (visible) {
      lifecycleToken.set(lifecycleToken.get() + 1);
      isDismissing.set(0);
      passedThreshold.set(0);

      cancelAnimation(translateY);
      cancelAnimation(backdropProgress);

      if (reducedMotion) {
        translateY.set(0);
        backdropProgress.set(
          withTiming(1, { duration: MOTION_DURATIONS.instant })
        );
      } else {
        const startY = Math.max(sheetHeight.get(), Math.round(windowHeight * 0.55), 320);
        translateY.set(startY);
        backdropProgress.set(0);

        backdropProgress.set(
          withTiming(1, { duration: MOTION_DURATIONS.fast + 40 })
        );
        translateY.set(withSpring(0, MOTION_SPRINGS.sheet));
      }
    } else if (mounted) {
      animateClosed(false);
    }
  }, [
    animateClosed,
    backdropProgress,
    isDismissing,
    lifecycleToken,
    mounted,
    passedThreshold,
    reducedMotion,
    sheetHeight,
    translateY,
    visible,
    windowHeight,
  ]);

  const handleSheetLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const measured = event.nativeEvent.layout.height;
      if (measured > 0) {
        sheetHeight.set(measured);
      }
    },
    [sheetHeight]
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-6, 6])
        .onStart(() => {
          'worklet';
          if (isDismissing.get() === 1) return;
          didPanActivate.set(1);
          cancelAnimation(translateY);
          passedThreshold.set(0);
        })
        .onUpdate((event) => {
          'worklet';
          if (isDismissing.get() === 1) return;

          const rawY = event.translationY;
          const nextY =
            rawY < 0
              ? Math.max(MAX_UPWARD_PULL, rawY * UPWARD_RUBBER_BAND)
              : rawY;

          translateY.set(nextY);

          if (
            nextY >= GESTURE_THRESHOLDS.sheetCloseDistance &&
            passedThreshold.get() === 0
          ) {
            passedThreshold.set(1);
            scheduleOnRN(fireThresholdTick);
          } else if (
            nextY < GESTURE_THRESHOLDS.sheetCloseDistance - 14 &&
            passedThreshold.get() === 1
          ) {
            passedThreshold.set(0);
          }
        })
        .onEnd((event) => {
          'worklet';
          if (isDismissing.get() === 1) return;

          const shouldClose =
            (event.translationY > GESTURE_THRESHOLDS.sheetCloseDistance &&
              event.velocityY >= -300) ||
            (event.velocityY > GESTURE_THRESHOLDS.sheetCloseVelocity &&
              event.translationY > 12);

          if (shouldClose) {
            isDismissing.set(1);
            const token = lifecycleToken.get();
            const targetY = Math.max(
              sheetHeight.get() + BOTTOM_SKIRT_HEIGHT,
              DEFAULT_SHEET_HEIGHT
            );

            backdropProgress.set(
              withTiming(0, {
                duration: reducedMotion
                  ? MOTION_DURATIONS.instant
                  : MOTION_DURATIONS.fast,
              })
            );

            if (reducedMotion) {
              translateY.set(
                withTiming(
                  targetY,
                  { duration: MOTION_DURATIONS.instant },
                  (finished) => {
                    if (finished) {
                      scheduleOnRN(finishGestureDismiss, token);
                    }
                  }
                )
              );
            } else {
              translateY.set(
                withSpring(
                  targetY,
                  {
                    ...MOTION_SPRINGS.swipeDismiss,
                    velocity: Math.max(event.velocityY, 420),
                    overshootClamping: true,
                  },
                  (finished) => {
                    if (finished) {
                      scheduleOnRN(finishGestureDismiss, token);
                    }
                  }
                )
              );
            }
          } else {
            passedThreshold.set(0);
            if (reducedMotion) {
              translateY.set(
                withTiming(0, { duration: MOTION_DURATIONS.instant })
              );
            } else {
              translateY.set(
                withSpring(0, {
                  ...MOTION_SPRINGS.sheet,
                  velocity: event.velocityY,
                })
              );
            }
          }
        })
        .onFinalize((_event, success) => {
          'worklet';
          const wasActive = didPanActivate.get() === 1;
          didPanActivate.set(0);
          if (success || !wasActive || isDismissing.get() === 1) return;
          if (translateY.get() !== 0) {
            passedThreshold.set(0);
            translateY.set(
              reducedMotion
                ? withTiming(0, { duration: MOTION_DURATIONS.instant })
                : withSpring(0, MOTION_SPRINGS.sheet)
            );
          }
        }),
    [
      backdropProgress,
      didPanActivate,
      finishGestureDismiss,
      fireThresholdTick,
      isDismissing,
      lifecycleToken,
      passedThreshold,
      reducedMotion,
      sheetHeight,
      translateY,
    ]
  );

  const backdropMaxOpacity = palette.isDark ? 0.74 : 0.42;

  const backdropAnimatedStyle = useAnimatedStyle(() => {
    const referenceHeight = Math.max(sheetHeight.get(), 280);
    const dragFade = interpolate(
      translateY.get(),
      [0, referenceHeight],
      [1, 0],
      Extrapolation.CLAMP
    );
    return {
      opacity: backdropProgress.get() * dragFade * backdropMaxOpacity,
    };
  }, [backdropMaxOpacity, backdropProgress, sheetHeight, translateY]);

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
  }));

  if (!mounted) {
    return null;
  }

  const maxSheetHeight = Math.round(windowHeight * maxHeightRatio);
  const bottomPadding = Math.max(insets.bottom, SPACING.sm) + BOTTOM_SKIRT_HEIGHT;
  const backdropTint = palette.isDark ? palette.bevelDark : palette.ink;
  const floatingShadow = THEME_SHADOWS[palette.mode].floating;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={requestClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: backdropTint },
            backdropAnimatedStyle,
          ]}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pencereyi kapat"
          onPress={requestClose}
          style={StyleSheet.absoluteFill}
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          enabled={Platform.OS !== 'web'}
          pointerEvents="box-none"
          style={styles.kav}
        >
          <Animated.View
            onLayout={handleSheetLayout}
            accessibilityViewIsModal
            accessibilityLabel={accessibilityLabel ?? title}
            style={[
              styles.sheetPositioner,
              floatingShadow,
              { maxWidth, maxHeight: maxSheetHeight + BOTTOM_SKIRT_HEIGHT },
              sheetAnimatedStyle,
            ]}
          >
            <View
              style={[
                styles.sheetSurface,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.borderSubtle,
                  paddingBottom: bottomPadding,
                },
              ]}
            >
              {/* 1:1 parmak takipli tutamak + rafine başlık şeridi */}
              <GestureDetector gesture={panGesture} touchAction="none">
                <View
                  style={[
                    styles.dragZone,
                    {
                      backgroundColor: palette.surfaceElevated,
                      borderBottomColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <View style={styles.handleRow}>
                    <View
                      style={[
                        styles.handleBar,
                        { backgroundColor: palette.inkSubtle },
                      ]}
                    />
                  </View>

                  <View style={styles.headerBar}>
                    <View style={styles.headerLeft}>
                      {headerIcon ? (
                        <View
                          style={[
                            styles.headerIconBadge,
                            {
                              backgroundColor: palette.surfaceSecondary,
                              borderColor: palette.borderSubtle,
                            },
                          ]}
                        >
                          {headerIcon}
                        </View>
                      ) : null}
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.headerTitle,
                          {
                            color: palette.ink,
                            fontFamily: FONTS.displayBold,
                          },
                        ]}
                      >
                        {title}
                      </Text>
                    </View>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Kapat"
                      onPress={requestClose}
                      hitSlop={10}
                      style={({ pressed }) => [
                        styles.closeBtn,
                        {
                          backgroundColor: pressed
                            ? palette.surfaceInteractive
                            : palette.surfaceSecondary,
                          borderColor: palette.borderSubtle,
                        },
                      ]}
                    >
                      <ClosePixelIcon size={13} color={palette.inkMuted} />
                    </Pressable>
                  </View>
                </View>
              </GestureDetector>

              <View style={styles.contentWrap}>{children}</View>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  kav: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 0,
  },
  sheetPositioner: {
    width: '100%',
    alignSelf: 'center',
    marginBottom: -BOTTOM_SKIRT_HEIGHT,
    borderTopLeftRadius: RADIUS.lg + 4,
    borderTopRightRadius: RADIUS.lg + 4,
  },
  sheetSurface: {
    borderWidth: 1,
    borderBottomWidth: 0,
    borderTopLeftRadius: RADIUS.lg + 4,
    borderTopRightRadius: RADIUS.lg + 4,
    overflow: 'hidden',
  },
  dragZone: {
    borderBottomWidth: 1,
  },
  handleRow: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    opacity: 0.45,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: 6,
    paddingBottom: 12,
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBadge: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    letterSpacing: 0.3,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentWrap: {
    flexShrink: 1,
  },
});
