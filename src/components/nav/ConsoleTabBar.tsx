import type { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CursorTriangleIcon,
  MemoryCardIcon,
  ProfilePixelIcon,
  TimerPixelIcon,
} from '@/components/icons/RetroIcons';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
import { triggerSelectHaptic } from '@/utils/haptics';
import { formatCountdown } from '@/utils/pomodoroHelpers';
import { playSoundEffect } from '@/utils/soundEffects';

type ConsoleTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

/**
 * Alt kısımda Görevler, Pomodoro ve Profil sayfaları arasında geçiş sağlayan PS1/Eski PC konsol çubuğu.
 */
export function ConsoleTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: ConsoleTabBarProps) {
  const { palette, settings } = useAppTheme();
  const { user } = useAuth();
  const { stats, syncStatus, isRunning, hasActiveTimerProgress, remainingSeconds } = useAppData();

  return (
    <View
      style={[
        styles.outerBar,
        {
          backgroundColor: palette.surface,
          borderTopColor: palette.bevelOutline,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <View style={[styles.topHighlight, { backgroundColor: palette.bevelLight }]} />

      <View style={styles.innerRow}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const isPomodoro = route.name === 'pomodoro';
          const isProfile = route.name === 'profile';

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              void triggerSelectHaptic(settings.hapticsEnabled);
              void playSoundEffect('click', settings.soundEnabled);
              navigateToTab(route.key);
            }
          };

          const label = isPomodoro ? 'POMODORO' : isProfile ? 'PROFİL' : 'GÖREVLER';
          const iconColor = isFocused ? palette.primary : palette.inkMuted;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              onPress={onPress}
              style={[
                styles.tabButton,
                {
                  backgroundColor: isFocused ? palette.surfaceAlt : 'transparent',
                  borderTopColor: isFocused ? palette.bevelDark : 'transparent',
                  borderLeftColor: isFocused ? palette.bevelDark : 'transparent',
                  borderBottomColor: isFocused ? palette.bevelLight : 'transparent',
                  borderRightColor: isFocused ? palette.bevelLight : 'transparent',
                },
              ]}
            >
              {isFocused ? (
                <View style={[styles.activeBar, { backgroundColor: palette.primary }]} />
              ) : null}

              <View style={styles.tabContent}>
                {isFocused ? <CursorTriangleIcon size={7} color={palette.primary} /> : null}

                {isPomodoro ? (
                  <TimerPixelIcon size={16} color={iconColor} />
                ) : isProfile ? (
                  <ProfilePixelIcon size={16} color={iconColor} />
                ) : (
                  <MemoryCardIcon size={16} color={iconColor} />
                )}

                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    {
                      color: isFocused ? palette.ink : palette.inkMuted,
                      fontFamily: isFocused ? FONTS.displayBold : FONTS.display,
                    },
                  ]}
                >
                  {label}
                </Text>

                {!isPomodoro && !isProfile && stats.activeCount > 0 ? (
                  <View
                    style={[
                      styles.badgePill,
                      {
                        backgroundColor: isFocused ? palette.primarySoft : palette.surfaceAlt,
                        borderColor: isFocused ? palette.primary : palette.bevelDark,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        {
                          color: isFocused ? palette.primary : palette.inkMuted,
                          fontFamily: FONTS.monoSemiBold,
                        },
                      ]}
                    >
                      {stats.activeCount}
                    </Text>
                  </View>
                ) : null}

                {isPomodoro && hasActiveTimerProgress ? (
                  <View
                    style={[
                      styles.badgePill,
                      {
                        backgroundColor: isRunning ? palette.warningSoft : palette.primarySoft,
                        borderColor: isRunning ? palette.warning : palette.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        {
                          color: isRunning ? palette.warning : palette.primary,
                          fontFamily: FONTS.monoSemiBold,
                        },
                      ]}
                    >
                      {formatCountdown(remainingSeconds)}
                    </Text>
                  </View>
                ) : null}

                {isProfile && user ? (
                  <View
                    style={[
                      styles.statusLed,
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
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerBar: {
    borderTopWidth: 1.5,
  },
  topHighlight: {
    height: 1.5,
    width: '100%',
  },
  innerRow: {
    flexDirection: 'row',
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: SPACING.sm,
    paddingTop: 6,
    gap: 6,
  },
  tabButton: {
    flex: 1,
    height: 46,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    paddingHorizontal: 4,
  },
  activeBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  tabLabel: {
    fontSize: 12,
    letterSpacing: 0.4,
  },
  badgePill: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
  },
  statusLed: {
    width: 6,
    height: 6,
  },
});
