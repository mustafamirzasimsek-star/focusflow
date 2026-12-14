import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import {
  LowPolyCrystal,
  SearchPixelIcon,
  SettingsPixelIcon,
  ThemeConsoleIcon,
} from '@/components/icons/RetroIcons';
import { BevelButton } from '@/components/ui/BevelBox';
import { useAppData } from '@/context/AppDataContext';
import { useI18n } from '@/i18n/useI18n';
import { useMotionPreference } from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, NUMERIC_TEXT_STYLE, PALETTES, RADIUS, SPACING } from '@/theme/tokens';
import { getGreetingTr, type MemoryStats } from '@/utils/todoHelpers';

interface ConsoleHeaderProps {
  stats: MemoryStats;
  searchOpen: boolean;
  onToggleSearch: () => void;
  onOpenSettings: () => void;
  scrollY?: SharedValue<number>;
}

const COMPACT_SCROLL_DISTANCE = 56;
const LIGHT_SURFACE = PALETTES.klasik.surface;
const LIGHT_BORDER = PALETTES.klasik.borderSubtle;
const LIGHT_RIM = PALETTES.klasik.bevelLight;

/**
 * Butino Görevler ekranı için editoryal, kaydırmaya duyarlı Grafit / Fildişi üst şerit.
 */
export function ConsoleHeader({
  stats,
  searchOpen,
  onToggleSearch,
  onOpenSettings,
  scrollY,
}: ConsoleHeaderProps) {
  const { palette, themeProgress, toggleThemeMode } = useAppTheme();
  const { lang, t } = useI18n();
  const { syncStatus } = useAppData();
  const { reducedMotion } = useMotionPreference();

  const fallbackScrollY = useSharedValue(0);
  const activeScrollY = scrollY ?? fallbackScrollY;
  const isDark = palette.isDark;
  const darkPalette = isDark ? palette : PALETTES.bios;
  const darkSurface = darkPalette.surface;
  const darkBorder = darkPalette.borderSubtle;
  const darkRim = darkPalette.bevelLight;

  const outerAnimStyle = useAnimatedStyle(() => {
    const y = activeScrollY.value;
    const shadowOpacity = interpolate(
      y,
      [0, COMPACT_SCROLL_DISTANCE],
      [0, isDark ? 0.36 : 0.1],
      Extrapolation.CLAMP
    );
    const elevation = interpolate(
      y,
      [0, COMPACT_SCROLL_DISTANCE],
      [0, isDark ? 5 : 3],
      Extrapolation.CLAMP
    );

    if (reducedMotion) {
      return {
        marginBottom: SPACING.sm,
        shadowOpacity,
        elevation,
      };
    }

    return {
      marginBottom: interpolate(
        y,
        [0, COMPACT_SCROLL_DISTANCE],
        [SPACING.sm, 4],
        Extrapolation.CLAMP
      ),
      shadowOpacity,
      elevation,
      transform: [
        {
          translateY: interpolate(
            y,
            [0, COMPACT_SCROLL_DISTANCE],
            [0, -1],
            Extrapolation.CLAMP
          ),
        },
      ],
    };
  });

  const panelThemeStyle = useAnimatedStyle(() => {
    const t = themeProgress.get();
    return {
      backgroundColor: interpolateColor(t, [0, 1], [LIGHT_SURFACE, darkSurface]),
      borderColor: interpolateColor(t, [0, 1], [LIGHT_BORDER, darkBorder]),
      borderTopColor: interpolateColor(t, [0, 1], [LIGHT_RIM, darkRim]),
    };
  }, [darkBorder, darkRim, darkSurface, themeProgress]);

  const innerAnimStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return {
        paddingVertical: 11,
        gap: 10,
      };
    }

    const y = activeScrollY.value;
    return {
      paddingVertical: interpolate(
        y,
        [0, COMPACT_SCROLL_DISTANCE],
        [11, 7],
        Extrapolation.CLAMP
      ),
      gap: interpolate(y, [0, COMPACT_SCROLL_DISTANCE], [10, 6], Extrapolation.CLAMP),
    };
  });

  const brandAnimStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return {
        transform: [{ scale: 1 }, { translateX: 0 }],
      };
    }

    const y = activeScrollY.value;
    return {
      transform: [
        {
          scale: interpolate(
            y,
            [0, COMPACT_SCROLL_DISTANCE],
            [1, 0.93],
            Extrapolation.CLAMP
          ),
        },
        {
          translateX: interpolate(
            y,
            [0, COMPACT_SCROLL_DISTANCE],
            [0, -4],
            Extrapolation.CLAMP
          ),
        },
      ],
    };
  });

  const scrollDockLineStyle = useAnimatedStyle(() => ({
    opacity: interpolate(activeScrollY.value, [8, 44], [0, 0.9], Extrapolation.CLAMP),
  }));

  const ledColor =
    syncStatus === 'synced'
      ? palette.success
      : syncStatus === 'syncing'
      ? palette.warning
      : syncStatus === 'error'
      ? palette.danger
      : palette.inkSubtle;

  const allCompleted = stats.totalCount > 0 && stats.completedCount === stats.totalCount;
  const greetingText = getGreetingTr(new Date().getHours(), lang);
  const completionRatio =
    stats.totalCount > 0 ? Math.min(1, Math.max(0, stats.completedCount / stats.totalCount)) : 0;
  const progressPercent = `${Math.round(completionRatio * 100)}%` as const;

  return (
    <Animated.View
      style={[
        styles.container,
        { shadowColor: palette.bevelDark },
        outerAnimStyle,
      ]}
    >
      <Animated.View style={[styles.panel, panelThemeStyle]}>
        <Animated.View style={[styles.inner, innerAnimStyle]}>
          <View style={styles.topRow}>
            <Animated.View style={[styles.brandRow, brandAnimStyle]}>
              <View
                style={[
                  styles.crystalFrame,
                  {
                    backgroundColor: palette.bgSecondary,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <LowPolyCrystal
                  size={24}
                  primaryColor={palette.brand.primary}
                  lightColor={
                    palette.isDark ? palette.brand.primaryMuted : palette.brand.primaryBorder
                  }
                  darkColor={
                    palette.isDark ? palette.brand.primaryBorder : palette.brand.primaryPressed
                  }
                />
              </View>
              <View style={styles.brandTextWrap}>
                <View style={styles.brandTitleRow}>
                  <Text style={[styles.title, { color: palette.ink, fontFamily: FONTS.displayBold }]}>
                    BUTINO
                  </Text>
                  <View style={[styles.syncLed, { backgroundColor: ledColor }]} />
                </View>
                <View style={styles.pulseRow}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.pulseText,
                      { color: palette.inkMuted, fontFamily: FONTS.uiMedium },
                    ]}
                  >
                    {greetingText}
                  </Text>
                  <Text
                    style={[
                      styles.pulseSep,
                      { color: palette.inkSubtle, fontFamily: FONTS.uiMedium },
                    ]}
                  >
                    ·
                  </Text>
                  {stats.activeCount > 0 ? (
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.pulseCount,
                        NUMERIC_TEXT_STYLE,
                        { color: palette.inkMuted, fontFamily: FONTS.numeric },
                      ]}
                    >
                      {t(
                        `${stats.activeCount} aktif görev`,
                        `${stats.activeCount} active ${stats.activeCount === 1 ? 'task' : 'tasks'}`
                      )}
                    </Text>
                  ) : (
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.pulseText,
                        {
                          color: allCompleted ? palette.success : palette.inkSubtle,
                          fontFamily: FONTS.uiMedium,
                        },
                      ]}
                    >
                      {allCompleted
                        ? t('Tümü tamamlandı', 'All completed')
                        : t('Gün temiz', 'Clear day')}
                    </Text>
                  )}
                </View>
              </View>
            </Animated.View>

            <View style={styles.actions}>
              <BevelButton
                accessibilityLabel={t('Ara ve sırala', 'Search and sort')}
                active={searchOpen}
                backgroundColor={searchOpen ? palette.brand.primarySoft : palette.surfaceSecondary}
                pressedBackgroundColor={
                  searchOpen ? palette.brand.primarySoft : palette.surfaceInteractive
                }
                style={
                  searchOpen ? { borderColor: palette.brand.primaryBorder } : undefined
                }
                onPress={onToggleSearch}
                contentStyle={styles.iconBtn}
              >
                <SearchPixelIcon
                  size={16}
                  color={searchOpen ? palette.brand.primary : palette.inkMuted}
                />
              </BevelButton>
              <BevelButton
                accessibilityLabel={t('Temayı değiştir', 'Switch theme')}
                backgroundColor={palette.surfaceSecondary}
                pressedBackgroundColor={palette.surfaceInteractive}
                onPress={toggleThemeMode}
                contentStyle={styles.iconBtn}
              >
                <ThemeConsoleIcon size={17} color={palette.ink} />
              </BevelButton>
              <BevelButton
                accessibilityLabel={t('Sistem ayarları', 'Settings')}
                backgroundColor={palette.surfaceSecondary}
                pressedBackgroundColor={palette.surfaceInteractive}
                onPress={onOpenSettings}
                contentStyle={styles.iconBtn}
              >
                <SettingsPixelIcon size={17} color={palette.ink} />
              </BevelButton>
            </View>
          </View>

          <View style={[styles.dividerLine, { backgroundColor: palette.divider }]} />

          {/* Sade Günlük İlerleme Çubuğu */}
          <View style={styles.memoryRow}>
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={t(
                `Günlük ilerleme: ${stats.totalCount} görevden ${stats.completedCount} tamamlandı`,
                `Daily progress: ${stats.completedCount} of ${stats.totalCount} tasks completed`
              )}
              accessibilityValue={{
                min: 0,
                max: Math.max(1, stats.totalCount),
                now: stats.completedCount,
              }}
              style={[
                styles.progressTrack,
                {
                  backgroundColor: palette.bgSecondary,
                  borderColor: palette.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: progressPercent,
                    backgroundColor: allCompleted ? palette.success : palette.brand.primary,
                  },
                ]}
              />
            </View>

            <View style={styles.ratioWrap}>
              <Text
                style={[
                  styles.ratioText,
                  NUMERIC_TEXT_STYLE,
                  {
                    color: allCompleted ? palette.success : palette.ink,
                    fontFamily: FONTS.numeric,
                  },
                ]}
              >
                {stats.completedCount}/{stats.totalCount}
              </Text>
              <Text
                style={[
                  styles.ratioSuffix,
                  {
                    color: allCompleted ? palette.success : palette.inkMuted,
                    fontFamily: FONTS.uiMedium,
                  },
                ]}
              >
                {allCompleted ? t('tümü tamam', 'all done') : t('tamamlandı', 'done')}
              </Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          pointerEvents="none"
          style={[
            styles.scrollDockLine,
            scrollDockLineStyle,
            { backgroundColor: palette.brand.primary },
          ]}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.sm,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    zIndex: 10,
  },
  panel: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    position: 'relative',
  },
  inner: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
    gap: 10,
  },
  scrollDockLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 1.5,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  crystalFrame: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  brandTextWrap: {
    justifyContent: 'center',
    gap: 1,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  pulseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pulseText: {
    fontSize: 11.5,
    fontWeight: '500',
    lineHeight: 15,
  },
  pulseSep: {
    fontSize: 11.5,
    fontWeight: '500',
    lineHeight: 15,
  },
  pulseCount: {
    fontSize: 11,
    lineHeight: 15,
  },
  title: {
    fontSize: 21,
    letterSpacing: 1.2,
    lineHeight: 24,
  },
  syncLed: {
    width: 6,
    height: 6,
    borderRadius: 1.5,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerLine: {
    height: 1,
    width: '100%',
  },
  memoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    flex: 1,
    height: 7,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.sm,
  },
  ratioWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  ratioText: {
    fontSize: 11.5,
    letterSpacing: 0.2,
  },
  ratioSuffix: {
    fontSize: 11,
    fontWeight: '500',
  },
});
