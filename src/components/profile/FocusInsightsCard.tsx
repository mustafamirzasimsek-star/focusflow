import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { ProBadge } from '@/components/pro/ProBadge';
import { useSubscription } from '@/context/SubscriptionContext';
import { useI18n } from '@/i18n/useI18n';
import {
  computeStreakDays,
  getLast7DaysSeries,
  type FocusHistoryMap,
} from '@/storage/focusHistoryStorage';
import {
  formatSessionTimeTr,
  type FocusSessionLogEntry,
} from '@/storage/sessionLogStorage';
import { MOTION_SPRINGS, useMotionPreference } from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, NUMERIC_TEXT_STYLE, RADIUS, SPACING, THEME_SHADOWS } from '@/theme/tokens';
import { triggerSelectHaptic } from '@/utils/haptics';
import { getLocalDateKey } from '@/utils/pomodoroHelpers';
import { playSoundEffect } from '@/utils/soundEffects';

interface FocusInsightsCardProps {
  history: FocusHistoryMap;
  entries: FocusSessionLogEntry[];
  dailyGoalMinutes?: number;
}

type InsightsTab = 'rhythm' | 'sessions';

const PREVIEW_BAR_HEIGHTS = [24, 48, 36, 62, 42, 76, 54] as const;

export function FocusInsightsCard({
  history,
  entries,
  dailyGoalMinutes = 60,
}: FocusInsightsCardProps) {
  const { palette, settings } = useAppTheme();
  const { lang, t } = useI18n();
  const { reducedMotion } = useMotionPreference();
  const { isPro, openPaywall } = useSubscription();
  const shadows = THEME_SHADOWS[palette.mode];

  const [activeTab, setActiveTab] = useState<InsightsTab>('rhythm');
  const tabIndicator = useSharedValue(0);

  useEffect(() => {
    const target = activeTab === 'sessions' ? 1 : 0;
    tabIndicator.value = reducedMotion
      ? withTiming(target, { duration: 0 })
      : withSpring(target, MOTION_SPRINGS.snappy);
  }, [activeTab, reducedMotion, tabIndicator]);

  const indicatorStyle = useAnimatedStyle(() => ({
    left: `${tabIndicator.value * 50}%`,
  }));

  const todayKey = getLocalDateKey();
  const series = useMemo(
    () => getLast7DaysSeries(history, todayKey, lang),
    [history, todayKey, lang]
  );
  const streakDays = useMemo(() => computeStreakDays(history, todayKey), [history, todayKey]);

  const weeklyMinutes = useMemo(
    () => series.reduce((sum, item) => sum + item.minutes, 0),
    [series]
  );
  const maxMinutes = useMemo(() => {
    const peak = series.reduce((max, item) => Math.max(max, item.minutes), 0);
    return Math.max(dailyGoalMinutes, peak, 25);
  }, [series, dailyGoalMinutes]);

  const visibleEntries = entries.slice(0, 8);

  const handleSelectTab = (next: InsightsTab) => {
    if (next === activeTab) return;
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setActiveTab(next);
  };

  const handleUnlockPress = () => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    openPaywall('analytics');
  };

  return (
    <View style={shadows.card}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: palette.borderSubtle,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text
              style={[
                styles.eyebrow,
                { color: palette.inkSubtle, fontFamily: FONTS.monoSemiBold },
              ]}
            >
              {t('ODAK ANALİZİ', 'FOCUS INSIGHTS')}
            </Text>
            {!isPro ? <ProBadge size="xs" /> : null}
          </View>

          {isPro ? (
            <View
              accessible
              accessibilityLabel={t(`${streakDays} gün odak serisi`, `${streakDays}-day focus streak`)}
              style={[
                styles.streakPill,
                {
                  backgroundColor:
                    streakDays > 0 ? palette.successSoft : palette.bgSecondary,
                  borderColor:
                    streakDays > 0 ? palette.success : palette.borderSubtle,
                },
              ]}
            >
              <Text
                style={[
                  styles.streakText,
                  NUMERIC_TEXT_STYLE,
                  {
                    color: streakDays > 0 ? palette.success : palette.inkMuted,
                    fontFamily: FONTS.numeric,
                  },
                ]}
              >
                {t(`${streakDays} gün seri`, `${streakDays}d streak`)}
              </Text>
            </View>
          ) : (
            <Text
              style={[
                styles.metaHint,
                NUMERIC_TEXT_STYLE,
                { color: palette.inkSubtle, fontFamily: FONTS.mono },
              ]}
            >
              {t('7 gün & günlük', '7-day & log')}
            </Text>
          )}
        </View>

        {isPro ? (
          <>
            {/* Apple Tarzı Segmented Kontrol: 7 Günlük Ritim | Son Oturumlar */}
            <View
              accessibilityRole="tablist"
              style={[
                styles.segmentOuter,
                {
                  backgroundColor: palette.bgSecondary,
                  borderColor: palette.borderSubtle,
                },
              ]}
            >
              <View style={styles.segmentTrack}>
                <Animated.View
                  style={[
                    styles.segmentIndicator,
                    shadows.card,
                    indicatorStyle,
                    {
                      backgroundColor: palette.surfaceElevated,
                      borderColor: palette.borderSubtle,
                    },
                  ]}
                />

                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: activeTab === 'rhythm' }}
                  onPress={() => handleSelectTab('rhythm')}
                  style={styles.segmentItem}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.segmentLabel,
                      {
                        color: activeTab === 'rhythm' ? palette.ink : palette.inkMuted,
                        fontFamily:
                          activeTab === 'rhythm' ? FONTS.uiBold : FONTS.uiSemiBold,
                        fontWeight: activeTab === 'rhythm' ? '700' : '600',
                      },
                    ]}
                  >
                    {t('7 Günlük Ritim', '7-Day Rhythm')}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: activeTab === 'sessions' }}
                  onPress={() => handleSelectTab('sessions')}
                  style={styles.segmentItem}
                >
                  <View style={styles.segmentLabelRow}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.segmentLabel,
                        {
                          color: activeTab === 'sessions' ? palette.ink : palette.inkMuted,
                          fontFamily:
                            activeTab === 'sessions' ? FONTS.uiBold : FONTS.uiSemiBold,
                          fontWeight: activeTab === 'sessions' ? '700' : '600',
                        },
                      ]}
                    >
                      {t('Son Oturumlar', 'Recent Sessions')}
                    </Text>
                    {entries.length > 0 ? (
                      <Text
                        style={[
                          styles.segmentCount,
                          NUMERIC_TEXT_STYLE,
                          {
                            color:
                              activeTab === 'sessions'
                                ? palette.brand.primary
                                : palette.inkSubtle,
                            fontFamily: FONTS.numeric,
                          },
                        ]}
                      >
                        {entries.length}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              </View>
            </View>

            {activeTab === 'rhythm' ? (
              <>
                <View style={styles.summaryRow}>
                  <View style={styles.summaryValueWrap}>
                    <Text
                      style={[
                        styles.weeklyValue,
                        NUMERIC_TEXT_STYLE,
                        { color: palette.ink, fontFamily: FONTS.numericBold },
                      ]}
                    >
                      {weeklyMinutes}
                    </Text>
                    <Text
                      style={[
                        styles.weeklyUnit,
                        { color: palette.inkMuted, fontFamily: FONTS.uiMedium },
                      ]}
                    >
                      {t('dk bu hafta', 'min this week')}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.goalHint,
                      NUMERIC_TEXT_STYLE,
                      { color: palette.inkSubtle, fontFamily: FONTS.numeric },
                    ]}
                  >
                    {t(`Hedef ${dailyGoalMinutes} dk/gün`, `Goal ${dailyGoalMinutes} min/day`)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.chartWell,
                    {
                      backgroundColor: palette.bgSecondary,
                      borderColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <View style={styles.barsRow}>
                    {series.map((day) => {
                      const ratio =
                        day.minutes > 0 ? Math.max(0.1, day.minutes / maxMinutes) : 0;
                      const barHeight = Math.round(ratio * 76);
                      const reachedGoal = day.minutes >= dailyGoalMinutes;
                      const fillColor = reachedGoal
                        ? palette.success
                        : day.isToday
                        ? palette.brand.primary
                        : palette.brand.primaryMuted;

                      return (
                        <View
                          key={day.dateKey}
                          accessible
                          accessibilityLabel={t(
                            `${day.shortLabel}: ${day.minutes} dakika`,
                            `${day.shortLabel}: ${day.minutes} minutes`
                          )}
                          style={styles.barCol}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.barTopLabel,
                              NUMERIC_TEXT_STYLE,
                              {
                                color: day.minutes > 0 ? palette.inkMuted : palette.inkSubtle,
                                fontFamily: FONTS.numeric,
                              },
                            ]}
                          >
                            {day.minutes > 0 ? day.minutes : '·'}
                          </Text>

                          <View
                            style={[
                              styles.barTrack,
                              {
                                backgroundColor: palette.surfaceSecondary,
                                borderColor: day.isToday
                                  ? palette.brand.primaryBorder
                                  : palette.divider,
                              },
                            ]}
                          >
                            {barHeight > 0 ? (
                              <View
                                style={[
                                  styles.barFill,
                                  {
                                    height: barHeight,
                                    backgroundColor: fillColor,
                                  },
                                ]}
                              />
                            ) : null}
                          </View>

                          <Text
                            style={[
                              styles.dayLabel,
                              {
                                color: day.isToday ? palette.ink : palette.inkMuted,
                                fontFamily: day.isToday ? FONTS.uiSemiBold : FONTS.ui,
                                fontWeight: day.isToday ? '600' : '400',
                              },
                            ]}
                          >
                            {day.shortLabel}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </>
            ) : visibleEntries.length === 0 ? (
              <View
                style={[
                  styles.emptyWell,
                  {
                    backgroundColor: palette.bgSecondary,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.emptyTitle,
                    { color: palette.inkMuted, fontFamily: FONTS.uiSemiBold },
                  ]}
                >
                  {t('Henüz kayıtlı odak oturumu yok.', 'No focus sessions logged yet.')}
                </Text>
                <Text
                  style={[
                    styles.emptySub,
                    { color: palette.inkSubtle, fontFamily: FONTS.ui },
                  ]}
                >
                  {t(
                    'Bir Pomodoro veya Kronometre oturumu tamamladığında burada listelenir.',
                    'Completed Pomodoro or Stopwatch sessions will appear here.'
                  )}
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.listWell,
                  {
                    backgroundColor: palette.bgSecondary,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                {visibleEntries.map((entry, idx) => {
                  const isStopwatch = entry.mode === 'stopwatch';
                  const modeLabel = isStopwatch
                    ? t('Kronometre', 'Stopwatch')
                    : t('Odak', 'Focus');
                  const titleText = entry.todoTitle?.trim() || modeLabel;
                  const timeText = formatSessionTimeTr(entry.completedAt);

                  return (
                    <React.Fragment key={entry.id}>
                      {idx > 0 ? (
                        <View style={[styles.divider, { backgroundColor: palette.divider }]} />
                      ) : null}
                      <View
                        accessible
                        accessibilityLabel={t(
                          `${entry.minutes} dakika, ${titleText}, saat ${timeText}`,
                          `${entry.minutes} minutes, ${titleText}, at ${timeText}`
                        )}
                        style={styles.logRow}
                      >
                        <View
                          style={[
                            styles.modeDot,
                            {
                              backgroundColor: isStopwatch
                                ? palette.success
                                : palette.brand.primary,
                            },
                          ]}
                        />

                        <Text
                          style={[
                            styles.durationText,
                            NUMERIC_TEXT_STYLE,
                            { color: palette.ink, fontFamily: FONTS.numericBold },
                          ]}
                        >
                          {entry.minutes} {t('dk', 'min')}
                        </Text>

                        <Text
                          style={[
                            styles.sepDot,
                            { color: palette.inkSubtle, fontFamily: FONTS.ui },
                          ]}
                        >
                          ·
                        </Text>

                        <Text
                          numberOfLines={1}
                          style={[
                            styles.titleText,
                            { color: palette.inkMuted, fontFamily: FONTS.uiMedium },
                          ]}
                        >
                          {titleText}
                        </Text>

                        <Text
                          style={[
                            styles.timeText,
                            NUMERIC_TEXT_STYLE,
                            { color: palette.inkSubtle, fontFamily: FONTS.numeric },
                          ]}
                        >
                          {timeText}
                        </Text>
                      </View>
                    </React.Fragment>
                  );
                })}
              </View>
            )}
          </>
        ) : (
          <View
            style={[
              styles.lockedWell,
              {
                backgroundColor: palette.bgSecondary,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            <View pointerEvents="none" style={styles.previewSilhouetteRow}>
              {PREVIEW_BAR_HEIGHTS.map((h, idx) => (
                <View key={idx} style={styles.previewCol}>
                  <View
                    style={[
                      styles.previewBar,
                      {
                        height: Math.round(h * 0.7),
                        backgroundColor:
                          idx === 5 ? palette.brand.primaryBorder : palette.surfaceInteractive,
                      },
                    ]}
                  />
                </View>
              ))}
            </View>

            <View style={styles.lockedContent}>
              <Text
                style={[
                  styles.lockedTitle,
                  { color: palette.ink, fontFamily: FONTS.uiBold },
                ]}
              >
                Odak ritmini ve oturum günlüğünü gör
              </Text>
              <Text
                style={[
                  styles.lockedDesc,
                  { color: palette.inkMuted, fontFamily: FONTS.ui },
                ]}
              >
                7 günlük aktivite grafiği, kesintisiz seri ve geçmiş oturumlar tek kartta.
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Odak Analizini Aç"
                onPress={handleUnlockPress}
                style={({ pressed }) => [
                  styles.unlockBtn,
                  {
                    backgroundColor: pressed
                      ? palette.brand.primaryPressed
                      : palette.brand.primary,
                    borderColor: palette.brand.primaryBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.unlockBtnText,
                    { color: palette.brand.onPrimary, fontFamily: FONTS.uiBold },
                  ]}
                >
                  Odak Analizini Aç
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 1.1,
  },
  metaHint: {
    fontSize: 11,
  },
  streakPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  streakText: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  segmentOuter: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 3,
  },
  segmentTrack: {
    flexDirection: 'row',
    position: 'relative',
    height: 32,
    overflow: 'hidden',
  },
  segmentIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '50%',
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  segmentLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  segmentLabel: {
    fontSize: 12,
    letterSpacing: 0.1,
  },
  segmentCount: {
    fontSize: 10.5,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryValueWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  weeklyValue: {
    fontSize: 24,
    lineHeight: 28,
  },
  weeklyUnit: {
    fontSize: 12,
    fontWeight: '500',
  },
  goalHint: {
    fontSize: 11,
  },
  chartWell: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  barTopLabel: {
    fontSize: 10,
    lineHeight: 13,
  },
  barTrack: {
    width: '100%',
    maxWidth: 26,
    height: 76,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 2,
  },
  dayLabel: {
    fontSize: 11,
  },
  emptyWell: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 4,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 11.5,
    lineHeight: 16,
    textAlign: 'center',
  },
  listWell: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 7,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  durationText: {
    fontSize: 12,
    minWidth: 42,
  },
  sepDot: {
    fontSize: 12,
  },
  titleText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
  },
  timeText: {
    fontSize: 11,
  },
  divider: {
    height: 1,
    marginHorizontal: 12,
  },
  lockedWell: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 12,
  },
  previewSilhouetteRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 54,
    gap: 8,
    paddingHorizontal: 8,
    opacity: 0.55,
  },
  previewCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  previewBar: {
    width: '100%',
    maxWidth: 24,
    borderRadius: RADIUS.sm,
  },
  lockedContent: {
    alignItems: 'center',
    gap: 6,
  },
  lockedTitle: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  lockedDesc: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  unlockBtn: {
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderWidth: 1,
    borderRadius: RADIUS.md,
  },
  unlockBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
});
