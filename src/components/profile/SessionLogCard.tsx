import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ProBadge } from '@/components/pro/ProBadge';
import { useSubscription } from '@/context/SubscriptionContext';
import {
  formatSessionTimeTr,
  type FocusSessionLogEntry,
} from '@/storage/sessionLogStorage';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, NUMERIC_TEXT_STYLE, RADIUS, SPACING, THEME_SHADOWS } from '@/theme/tokens';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';

interface SessionLogCardProps {
  entries: FocusSessionLogEntry[];
}

const PREVIEW_ROWS = [
  { id: 'p1', minutes: '25 dk', label: 'Odak oturumu', time: '14:30' },
  { id: 'p2', minutes: '18 dk', label: 'Kronometre kaydı', time: '11:15' },
  { id: 'p3', minutes: '50 dk', label: 'Derin çalışma', time: '09:00' },
] as const;

export function SessionLogCard({ entries }: SessionLogCardProps) {
  const { palette, settings } = useAppTheme();
  const { isPro, openPaywall } = useSubscription();
  const shadows = THEME_SHADOWS[palette.mode];

  const visibleEntries = entries.slice(0, 8);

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
              OTURUM GÜNLÜĞÜ
            </Text>
            {!isPro ? <ProBadge size="xs" /> : null}
          </View>

          {isPro ? (
            <Text
              style={[
                styles.countText,
                NUMERIC_TEXT_STYLE,
                { color: palette.inkMuted, fontFamily: FONTS.numeric },
              ]}
            >
              {entries.length} kayıt
            </Text>
          ) : (
            <Text
              style={[
                styles.countText,
                { color: palette.inkSubtle, fontFamily: FONTS.mono },
              ]}
            >
              Son oturumlar
            </Text>
          )}
        </View>

        {isPro ? (
          visibleEntries.length === 0 ? (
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
                  { color: palette.inkMuted, fontFamily: FONTS.monoMedium },
                ]}
              >
                Henüz kayıtlı odak oturumu yok.
              </Text>
              <Text
                style={[
                  styles.emptySub,
                  { color: palette.inkSubtle, fontFamily: FONTS.mono },
                ]}
              >
                Bir Pomodoro veya Kronometre oturumu tamamladığında burada listelenir.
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
                const modeLabel = isStopwatch ? 'Kronometre' : 'Odak';
                const titleText = entry.todoTitle?.trim() || modeLabel;
                const timeText = formatSessionTimeTr(entry.completedAt);

                return (
                  <React.Fragment key={entry.id}>
                    {idx > 0 ? (
                      <View style={[styles.divider, { backgroundColor: palette.divider }]} />
                    ) : null}
                    <View
                      accessible
                      accessibilityLabel={`${entry.minutes} dakika, ${titleText}, saat ${timeText}`}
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
                        {entry.minutes} dk
                      </Text>

                      <Text
                        style={[
                          styles.sepDot,
                          { color: palette.inkSubtle, fontFamily: FONTS.mono },
                        ]}
                      >
                        ·
                      </Text>

                      <Text
                        numberOfLines={1}
                        style={[
                          styles.titleText,
                          { color: palette.inkMuted, fontFamily: FONTS.monoMedium },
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
          )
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
            <View pointerEvents="none" style={styles.previewList}>
              {PREVIEW_ROWS.map((row, idx) => (
                <React.Fragment key={row.id}>
                  {idx > 0 ? (
                    <View style={[styles.divider, { backgroundColor: palette.divider }]} />
                  ) : null}
                  <View style={styles.previewRow}>
                    <View
                      style={[styles.modeDot, { backgroundColor: palette.brand.primaryBorder }]}
                    />
                    <Text
                      style={[
                        styles.durationText,
                        NUMERIC_TEXT_STYLE,
                        { color: palette.inkMuted, fontFamily: FONTS.numeric },
                      ]}
                    >
                      {row.minutes}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.titleText,
                        { color: palette.inkSubtle, fontFamily: FONTS.mono },
                      ]}
                    >
                      {row.label}
                    </Text>
                    <Text
                      style={[
                        styles.timeText,
                        NUMERIC_TEXT_STYLE,
                        { color: palette.inkSubtle, fontFamily: FONTS.numeric },
                      ]}
                    >
                      {row.time}
                    </Text>
                  </View>
                </React.Fragment>
              ))}
            </View>

            <View style={styles.lockedContent}>
              <Text
                style={[
                  styles.lockedTitle,
                  { color: palette.ink, fontFamily: FONTS.displayBold },
                ]}
              >
                Oturum geçmişini tek akışta gör
              </Text>
              <Text
                style={[
                  styles.lockedDesc,
                  { color: palette.inkMuted, fontFamily: FONTS.mono },
                ]}
              >
                Tamamladığın Pomodoro ve Kronometre oturumlarını saat ve görev bazında izle.
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Oturum Günlüğünü Aç"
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
                    { color: palette.brand.onPrimary, fontFamily: FONTS.displayBold },
                  ]}
                >
                  Oturum Günlüğünü Aç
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
  countText: {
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
    fontSize: 12,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 11,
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
    fontSize: 12,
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
  previewList: {
    opacity: 0.52,
    gap: 2,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 7,
  },
  lockedContent: {
    alignItems: 'center',
    gap: 6,
  },
  lockedTitle: {
    fontSize: 14,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  lockedDesc: {
    fontSize: 11.5,
    lineHeight: 16,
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
    fontSize: 12.5,
    letterSpacing: 0.3,
  },
});
