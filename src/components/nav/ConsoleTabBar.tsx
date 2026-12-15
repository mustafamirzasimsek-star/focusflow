import React, { useEffect, useRef } from 'react';
import {
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { EdgeInsets } from 'react-native-safe-area-context';
import {
  ChronoHourglassIcon,
  MemoryCardIcon,
  ProfilePixelIcon,
  TimerPixelIcon,
} from '@/components/icons/RetroIcons';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/i18n/useI18n';
import {
  MOTION_DURATIONS,
  MOTION_SPRINGS,
  useMotionPreference,
} from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import {
  FONTS,
  NUMERIC_TEXT_STYLE,
  PALETTES,
  type Palette,
  RADIUS,
  SPACING,
} from '@/theme/tokens';
import type { SyncStatus } from '@/types/auth';
import { triggerSelectHaptic } from '@/utils/haptics';
import { formatCountdown } from '@/utils/pomodoroHelpers';
import { playSoundEffect } from '@/utils/soundEffects';

export interface ConsoleTabBarProps {
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  pagerProgress: SharedValue<number>;
  insets: EdgeInsets;
}

const TAB_GAP = 8;

const TAB_ITEMS = [
  {
    key: 'index',
    routeName: 'index',
    labelTr: 'Liste',
    labelEn: 'Tasks',
    a11yTr: 'Liste sekmesi',
    a11yEn: 'Tasks tab',
  },
  {
    key: 'pomodoro',
    routeName: 'pomodoro',
    labelTr: 'Odak',
    labelEn: 'Focus',
    a11yTr: 'Odak sekmesi',
    a11yEn: 'Focus tab',
  },
  {
    key: 'countdown',
    routeName: 'countdown',
    labelTr: 'Geri Sayım',
    labelEn: 'Countdowns',
    a11yTr: 'Geri Sayım sekmesi',
    a11yEn: 'Countdowns tab',
  },
  {
    key: 'profile',
    routeName: 'profile',
    labelTr: 'Profil',
    labelEn: 'Profile',
    a11yTr: 'Profil sekmesi',
    a11yEn: 'Profile tab',
  },
] as const;

interface ConsoleTabItemProps {
  routeName: string;
  label: string;
  accessibilityLabel: string;
  isFocused: boolean;
  palette: Palette;
  reducedMotion: boolean;
  activeTaskCount: number;
  compact: boolean;
  hasActiveTimerProgress: boolean;
  isRunning: boolean;
  remainingSeconds: number;
  hasUser: boolean;
  syncStatus: SyncStatus;
  onPress: () => void;
}

function ConsoleTabItem({
  routeName,
  label,
  accessibilityLabel,
  isFocused,
  palette,
  reducedMotion,
  activeTaskCount,
  compact,
  hasActiveTimerProgress,
  isRunning,
  remainingSeconds,
  hasUser,
  syncStatus,
  onPress,
}: ConsoleTabItemProps) {
  const isPomodoro = routeName === 'pomodoro';
  const isProfile = routeName === 'profile';
  const isCountdown = routeName === 'countdown';
  const isTasks = routeName === 'index';

  const iconScale = useSharedValue(isFocused ? 1.03 : 1);
  const focusProgress = useSharedValue(isFocused ? 1 : 0);
  const pressProgress = useSharedValue(0);
  const prevFocusedRef = useRef(isFocused);

  useEffect(() => {
    const justFocused = isFocused && !prevFocusedRef.current;
    prevFocusedRef.current = isFocused;

    if (reducedMotion) {
      focusProgress.set(isFocused ? 1 : 0);
      iconScale.set(1);
      return;
    }

    focusProgress.set(withSpring(isFocused ? 1 : 0, MOTION_SPRINGS.snappy));

    if (justFocused) {
      iconScale.set(
        withSequence(
          withSpring(1.12, MOTION_SPRINGS.tactile),
          withSpring(1.03, MOTION_SPRINGS.snappy)
        )
      );
    } else {
      iconScale.set(withSpring(isFocused ? 1.03 : 1, MOTION_SPRINGS.snappy));
    }
  }, [focusProgress, iconScale, isFocused, reducedMotion]);

  const contentAnimatedStyle = useAnimatedStyle(() => {
    const press = pressProgress.get();
    const scale = reducedMotion ? 1 : interpolate(press, [0, 1], [1, 0.97]);
    const opacity = reducedMotion ? interpolate(press, [0, 1], [1, 0.84]) : 1;

    return {
      opacity,
      transform: [{ scale }],
    };
  }, [pressProgress, reducedMotion]);

  const iconAnimatedStyle = useAnimatedStyle(() => {
    const liftY = reducedMotion
      ? 0
      : interpolate(focusProgress.get(), [0, 1], [0, -0.75]);

    return {
      transform: [{ translateY: liftY }, { scale: iconScale.get() }],
    };
  }, [focusProgress, iconScale, reducedMotion]);

  const iconColor = isFocused ? palette.brand.primary : palette.inkMuted;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}} aria-current={isFocused ? 'page' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={compact && isPomodoro && hasActiveTimerProgress ? formatCountdown(remainingSeconds) : undefined}
      onPress={onPress}
      onPressIn={() => {
        pressProgress.set(
          reducedMotion
            ? withTiming(1, { duration: MOTION_DURATIONS.instant })
            : withSpring(1, MOTION_SPRINGS.tactile)
        );
      }}
      onPressOut={() => {
        pressProgress.set(
          reducedMotion
            ? withTiming(0, { duration: MOTION_DURATIONS.instant })
            : withSpring(0, MOTION_SPRINGS.tactile)
        );
      }}
      style={[styles.tabButton, compact && styles.compactButton]}
    >
      <Animated.View style={[styles.tabContent, compact && styles.compactContent, contentAnimatedStyle]}>
        <Animated.View style={iconAnimatedStyle}>
          {isPomodoro ? (
            <TimerPixelIcon size={17} color={iconColor} />
          ) : isCountdown ? (
            <ChronoHourglassIcon size={17} primaryColor={iconColor} accentColor={iconColor} running={false} />
          ) : isProfile ? (
            <ProfilePixelIcon size={17} color={iconColor} />
          ) : (
            <MemoryCardIcon size={17} color={iconColor} />
          )}
        </Animated.View>

        <Text
          numberOfLines={1}
          style={[
            styles.tabLabel,
            compact && styles.compactLabel,
            {
              color: isFocused ? palette.ink : palette.inkMuted,
              fontFamily: isFocused ? FONTS.uiBold : FONTS.uiMedium,
              fontWeight: isFocused ? '700' : '500',
            },
          ]}
        >
          {label}
        </Text>

        {isTasks && !compact && activeTaskCount > 0 ? (
          <View
            style={[
              styles.badgePill,
              {
                backgroundColor: isFocused
                  ? palette.brand.primarySoft
                  : palette.surface,
                borderColor: isFocused
                  ? palette.brand.primaryBorder
                  : palette.borderSubtle,
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                NUMERIC_TEXT_STYLE,
                {
                  color: isFocused ? palette.brand.primary : palette.inkMuted,
                  fontFamily: FONTS.numericBold,
                },
              ]}
            >
              {activeTaskCount}
            </Text>
          </View>
        ) : null}

        {isPomodoro && hasActiveTimerProgress && !compact ? (
          <View
            style={[
              styles.badgePill,
              styles.timerBadgePill,
              {
                backgroundColor: isRunning
                  ? palette.warningSoft
                  : palette.brand.primarySoft,
                borderColor: isRunning
                  ? palette.warning
                  : palette.brand.primaryBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                NUMERIC_TEXT_STYLE,
                {
                  color: isRunning ? palette.warning : palette.brand.primary,
                  fontFamily: FONTS.numericBold,
                },
              ]}
            >
              {formatCountdown(remainingSeconds)}
            </Text>
          </View>
        ) : null}

        {compact && isPomodoro && hasActiveTimerProgress && (
          <View pointerEvents="none" style={[styles.compactLed, { backgroundColor: isRunning ? palette.warning : palette.brand.primary }]} />
        )}
        {isProfile && hasUser ? (
          <View
            style={[
              styles.statusLed,
              compact && styles.compactLed,
              {
                backgroundColor:
                  syncStatus === 'error'
                    ? palette.danger
                    : syncStatus === 'syncing'
                    ? palette.warning
                    : palette.success,
              },
            ]}
          />
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Butino'nun dört ana ekranını başparmak bölgesinde tutan alt menü.
 */
export function ConsoleTabBar({
  activeIndex,
  onSelectIndex,
  pagerProgress,
  insets,
}: ConsoleTabBarProps) {
  const { palette, settings, themeProgress } = useAppTheme();
  const { t } = useI18n();
  const { reducedMotion } = useMotionPreference();
  const { user } = useAuth();
  const { stats, syncStatus, isRunning, hasActiveTimerProgress, remainingSeconds } =
    useAppData();

  const tabCount = TAB_ITEMS.length;
  const compact = useWindowDimensions().width < 515;
  const tabWidthSV = useSharedValue(0);

  const handleTrackLayout = (event: LayoutChangeEvent) => {
    const trackWidth = event.nativeEvent.layout.width;
    if (trackWidth <= 0) return;
    const singleTabWidth = (trackWidth - TAB_GAP * (tabCount - 1)) / tabCount;
    tabWidthSV.set(singleTabWidth);
  };

  const darkPalette = palette.isDark ? palette : PALETTES.bios;
  const darkBgSecondary = darkPalette.bgSecondary;
  const darkSurfaceSecondary = darkPalette.surfaceSecondary;
  const darkBorderSubtle = darkPalette.borderSubtle;
  const darkBrandPrimary = darkPalette.brand.primary;

  const dockAnimatedStyle = useAnimatedStyle(() => {
    const t = themeProgress.get();
    return {
      backgroundColor: interpolateColor(
        t,
        [0, 1],
        [PALETTES.klasik.bgSecondary, darkBgSecondary]
      ),
      borderTopColor: interpolateColor(
        t,
        [0, 1],
        [PALETTES.klasik.borderSubtle, darkBorderSubtle]
      ),
    };
  }, [darkBgSecondary, darkBorderSubtle, themeProgress]);

  const slidingPillStyle = useAnimatedStyle(() => {
    const width = tabWidthSV.get();
    const t = themeProgress.get();

    const backgroundColor = interpolateColor(
      t,
      [0, 1],
      [PALETTES.klasik.surfaceSecondary, darkSurfaceSecondary]
    );
    const borderColor = interpolateColor(
      t,
      [0, 1],
      [PALETTES.klasik.borderSubtle, darkBorderSubtle]
    );

    if (width <= 0) {
      return {
        opacity: 0,
        width: 0,
        backgroundColor,
        borderColor,
        transform: [{ translateX: 0 }],
      };
    }

    return {
      opacity: 1,
      width,
      backgroundColor,
      borderColor,
      transform: [{ translateX: pagerProgress.get() * (width + TAB_GAP) }],
    };
  }, [darkBorderSubtle, darkSurfaceSecondary, pagerProgress, tabWidthSV, themeProgress]);

  const indicatorBarStyle = useAnimatedStyle(() => {
    const t = themeProgress.get();
    return {
      backgroundColor: interpolateColor(
        t,
        [0, 1],
        [PALETTES.klasik.brand.primary, darkBrandPrimary]
      ),
    };
  }, [darkBrandPrimary, themeProgress]);

  return (
    <Animated.View
      style={[
        styles.outerBar,
        dockAnimatedStyle,
        {
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <View style={styles.innerRow}>
        <View style={styles.tabsTrack} onLayout={handleTrackLayout}>
          <Animated.View
            pointerEvents="none"
            style={[styles.slidingPill, slidingPillStyle]}
          >
            <Animated.View style={[styles.activeBar, indicatorBarStyle]} />
          </Animated.View>

          {TAB_ITEMS.map((item, index) => {
            const isFocused = activeIndex === index;

            const handlePress = () => {
              if (!isFocused) {
                void triggerSelectHaptic(settings.hapticsEnabled);
                void playSoundEffect('click', settings.soundEnabled);
                onSelectIndex(index);
              }
            };

            return (
              <ConsoleTabItem
                key={item.key}
                routeName={item.routeName}
                label={t(item.labelTr, item.labelEn)}
                accessibilityLabel={t(item.a11yTr, item.a11yEn)}
                isFocused={isFocused}
                palette={palette}
                reducedMotion={reducedMotion}
                activeTaskCount={stats.activeCount}
                compact={compact}
                hasActiveTimerProgress={hasActiveTimerProgress}
                isRunning={isRunning}
                remainingSeconds={remainingSeconds}
                hasUser={Boolean(user)}
                syncStatus={syncStatus}
                onPress={handlePress}
              />
            );
          })}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outerBar: {
    borderTopWidth: 1,
  },
  innerRow: {
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: 7,
  },
  tabsTrack: {
    position: 'relative',
    flexDirection: 'row',
    width: '100%',
    gap: TAB_GAP,
  },
  slidingPill: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 48,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  tabButton: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  activeBar: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 2,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  compactButton: { paddingHorizontal: 2 },
  compactContent: { flexDirection: 'column', gap: 3, width: '100%' },
  compactLabel: { fontSize: 11.5, letterSpacing: 0, maxWidth: '100%' },
  compactLed: { position: 'absolute', width: 6, height: 6, borderRadius: 3, top: 1, right: 7 },
  tabLabel: {
    fontSize: 12.5,
    letterSpacing: 0.1,
  },
  badgePill: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  timerBadgePill: {
    paddingHorizontal: 5,
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 13,
    letterSpacing: 0.2,
  },
  statusLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
