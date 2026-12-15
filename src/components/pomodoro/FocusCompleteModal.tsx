import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MotionReveal } from '@/components/ui/MotionReveal';
import { useMotionPreference } from '@/theme/motion';
import { CheckPixelIcon } from '@/components/icons/RetroIcons';
import { ButiMascot } from '@/components/onboarding/ButiMascot';
import { BevelBox, BevelButton } from '@/components/ui/BevelBox';
import { useI18n } from '@/i18n/useI18n';
import { useAppTheme } from '@/theme/ThemeContext';
import {
  FONTS,
  NUMERIC_TEXT_STYLE,
  RADIUS,
  SPACING,
  THEME_SHADOWS,
} from '@/theme/tokens';
import { triggerSuccessHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';

export interface CompletedSessionSummary {
  minutes: number;
  completedPhase: 'odak';
  nextPhase: 'kisa_mola' | 'uzun_mola';
  nextBreakMinutes: number;
  todoId: string | null;
  todoTitle: string | null;
  todoAlreadyCompleted: boolean;
  streakDays: number;
}

export interface FocusCompleteModalProps {
  summary: CompletedSessionSummary | null;
  onDismiss: () => void;
  onStartBreak: () => void;
  onCompleteLinkedTodo: (todoId: string) => void;
}

function FocusCompleteContent({
  summary,
  onDismiss,
  onStartBreak,
  onCompleteLinkedTodo,
}: {
  summary: CompletedSessionSummary;
  onDismiss: () => void;
  onStartBreak: () => void;
  onCompleteLinkedTodo: (todoId: string) => void;
}) {
  const { palette, settings } = useAppTheme();
  const { t } = useI18n();
  const { reducedMotion } = useMotionPreference();
  const [linkedCompletedNow, setLinkedCompletedNow] = useState(false);

  const canCompleteTodo =
    Boolean(summary.todoId) && !summary.todoAlreadyCompleted && !linkedCompletedNow;

  const breakCtaLabel =
    summary.nextPhase === 'uzun_mola'
      ? t(
          `Uzun Molaya Geç (${summary.nextBreakMinutes} dk)`,
          `Start Long Break (${summary.nextBreakMinutes} min)`
        )
      : t(
          `Molaya Geç (${summary.nextBreakMinutes} dk)`,
          `Start Break (${summary.nextBreakMinutes} min)`
        );

  const handleCompleteTodo = () => {
    if (!summary.todoId || linkedCompletedNow) return;
    void triggerSuccessHaptic(settings.hapticsEnabled);
    void playSoundEffect('complete', settings.soundEnabled);
    setLinkedCompletedNow(true);
    onCompleteLinkedTodo(summary.todoId);
  };

  return (
    <Modal
      visible
      transparent
      animationType={reducedMotion ? "none" : "fade"}
      onRequestClose={onDismiss}
    >
      <View
        style={[
          styles.backdrop,
          { backgroundColor: palette.scrim },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Kapanış penceresini kapat', 'Close completion modal')}
          onPress={onDismiss}
          style={StyleSheet.absoluteFill}
        />

        <MotionReveal style={[styles.dialogWrap, THEME_SHADOWS[palette.mode].floating]}>
          <BevelBox
            variant="elevated"
            backgroundColor={palette.surfaceElevated}
            style={{ borderColor: palette.borderSubtle }}
            innerStyle={styles.dialogInner}
          >
            <View style={styles.hero}>
              <ButiMascot scene="finish" size={88} celebrating />

              <Text
                style={[
                  styles.eyebrow,
                  { color: palette.success, fontFamily: FONTS.uiSemiBold },
                ]}
              >
                {t('ODAK TAMAMLANDI', 'FOCUS COMPLETE')}
              </Text>

              <Text
                accessibilityRole="header"
                style={[
                  styles.title,
                  { color: palette.ink, fontFamily: FONTS.uiBold },
                ]}
              >
                {linkedCompletedNow
                  ? t('Görevini tamamladın.', 'Task completed.')
                  : t('Odak turunu tamamladın.', 'Focus session complete.')}
              </Text>
            </View>

            {/* İstatistik Rozetleri */}
            <View style={styles.pillsRow}>
              <View
                style={[
                  styles.statPill,
                  {
                    backgroundColor: palette.brand.primarySoft,
                    borderColor: palette.brand.primaryBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statPillText,
                    NUMERIC_TEXT_STYLE,
                    { color: palette.brand.primary, fontFamily: FONTS.numericBold },
                  ]}
                >
                  {t(`+${summary.minutes} dk eklendi`, `+${summary.minutes} min logged`)}
                </Text>
              </View>

              {summary.streakDays > 0 ? (
                <View
                  style={[
                    styles.statPill,
                    {
                      backgroundColor: palette.successSoft,
                      borderColor: palette.success,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statPillText,
                      NUMERIC_TEXT_STYLE,
                      { color: palette.success, fontFamily: FONTS.numericBold },
                    ]}
                  >
                    {t(`${summary.streakDays} gün seri`, `${summary.streakDays}-day streak`)}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Bağlı Görev Tamamlama Seçeneği */}
            {summary.todoId && summary.todoTitle ? (
              <View
                style={[
                  styles.linkedCard,
                  {
                    backgroundColor: palette.bgSecondary,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.linkedTitle,
                    { color: palette.ink, fontFamily: FONTS.uiSemiBold },
                  ]}
                >
                  {summary.todoTitle}
                </Text>

                {canCompleteTodo ? (
                  <BevelButton
                    accessibilityRole="button"
                    accessibilityLabel={t('Bağlı Görevi Tamamla', 'Complete Linked Task')}
                    onPress={handleCompleteTodo}
                    backgroundColor={palette.successSoft}
                    pressedBackgroundColor={palette.surfaceInteractive}
                    style={{ borderColor: palette.success }}
                    contentStyle={styles.completeTodoContent}
                  >
                    <CheckPixelIcon size={13} color={palette.success} />
                    <Text
                      style={[
                        styles.completeTodoText,
                        { color: palette.success, fontFamily: FONTS.uiBold },
                      ]}
                    >
                      {t('Bağlı Görevi Tamamla', 'Complete Linked Task')}
                    </Text>
                  </BevelButton>
                ) : (
                  <View style={styles.doneBadgeRow}>
                    <CheckPixelIcon size={13} color={palette.success} />
                    <Text
                      style={[
                        styles.doneBadgeText,
                        { color: palette.success, fontFamily: FONTS.uiMedium },
                      ]}
                    >
                      {t('Görev tamamlandı', 'Task completed')}
                    </Text>
                  </View>
                )}
              </View>
            ) : null}

            {/* Eylemler */}
            <View style={styles.actions}>
              <BevelButton
                accessibilityRole="button"
                accessibilityLabel={breakCtaLabel}
                onPress={onStartBreak}
                backgroundColor={palette.brand.primary}
                pressedBackgroundColor={palette.brand.primaryPressed}
                style={styles.fullBtn}
                contentStyle={styles.primaryCtaContent}
              >
                <Text
                  style={[
                    styles.primaryCtaText,
                    NUMERIC_TEXT_STYLE,
                    { color: palette.brand.onPrimary, fontFamily: FONTS.uiBold },
                  ]}
                >
                  {breakCtaLabel}
                </Text>
              </BevelButton>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Şimdilik Kapat', 'Dismiss for Now')}
                onPress={onDismiss}
                style={({ pressed }) => [
                  styles.dismissBtn,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Text
                  style={[
                    styles.dismissText,
                    { color: palette.inkMuted, fontFamily: FONTS.uiMedium },
                  ]}
                >
                  {t('Şimdilik Kapat', 'Dismiss for Now')}
                </Text>
              </Pressable>
            </View>
          </BevelBox>
        </MotionReveal>
      </View>
    </Modal>
  );
}

/**
 * Bir Pomodoro odak oturumu doğal biçimde tamamlandığında açılan kutlama ve mola geçiş ritüeli.
 */
export function FocusCompleteModal({
  summary,
  onDismiss,
  onStartBreak,
  onCompleteLinkedTodo,
}: FocusCompleteModalProps) {
  if (!summary) return null;

  return (
    <FocusCompleteContent
      key={`focus-complete-${summary.minutes}-${summary.todoId ?? 'none'}`}
      summary={summary}
      onDismiss={onDismiss}
      onStartBreak={onStartBreak}
      onCompleteLinkedTodo={onCompleteLinkedTodo}
    />
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  dialogWrap: {
    width: '100%',
    maxWidth: 380,
    borderRadius: RADIUS.md,
  },
  dialogInner: {
    padding: SPACING.xl,
    gap: 16,
    alignItems: 'center',
  },
  hero: {
    alignItems: 'center',
    gap: 8,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 21,
    fontWeight: '700',
    lineHeight: 27,
    textAlign: 'center',
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  statPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  statPillText: {
    fontSize: 12,
  },
  linkedCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 10,
  },
  linkedTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  completeTodoContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  completeTodoText: {
    fontSize: 13,
    fontWeight: '700',
  },
  doneBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  doneBadgeText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  actions: {
    width: '100%',
    gap: 10,
    alignItems: 'center',
  },
  fullBtn: {
    width: '100%',
  },
  primaryCtaContent: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryCtaText: {
    fontSize: 14,
    fontWeight: '700',
  },
  dismissBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  dismissText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
