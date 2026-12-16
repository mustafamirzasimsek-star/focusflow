import React, { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CheckPixelIcon } from '@/components/icons/RetroIcons';
import { BevelBox, BevelButton } from '@/components/ui/BevelBox';
import { MotionReveal } from '@/components/ui/MotionReveal';
import { SuccessSignal } from '@/components/ui/SuccessSignal';
import { useI18n } from '@/i18n/useI18n';
import { useMotionPreference } from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, MIN_TOUCH_TARGET, NUMERIC_TEXT_STYLE, RADIUS, SPACING, THEME_SHADOWS } from '@/theme/tokens';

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
  onCompleteLinkedTodo: (todoId: string) => Promise<boolean>;
}

function FocusCompleteContent({
  summary, onDismiss, onStartBreak, onCompleteLinkedTodo,
}: Omit<FocusCompleteModalProps, 'summary'> & { summary: CompletedSessionSummary }) {
  const { palette: p } = useAppTheme();
  const { t } = useI18n();
  const { reducedMotion } = useMotionPreference();
  const { height } = useWindowDimensions();
  const [completed, setCompleted] = useState(summary.todoAlreadyCompleted);
  const [taskStatus, setTaskStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const submitting = useRef(false);
  const starting = useRef(false);
  const longBreak = summary.nextPhase === 'uzun_mola';
  const duration = t(`${summary.minutes} dk`, `${summary.minutes} min`);
  const breakLabel = longBreak
    ? t(`Uzun molayı başlat (${summary.nextBreakMinutes} dk)`, `Start long break (${summary.nextBreakMinutes} min)`)
    : t(`Molayı başlat (${summary.nextBreakMinutes} dk)`, `Start break (${summary.nextBreakMinutes} min)`);
  const saving = taskStatus === 'saving';

  const completeTask = async () => {
    if (!summary.todoId || completed || submitting.current) return;
    submitting.current = true;
    setTaskStatus('saving');
    try {
      const ok = await onCompleteLinkedTodo(summary.todoId);
      if (ok) setCompleted(true);
      setTaskStatus(ok ? 'idle' : 'error');
    } catch {
      setTaskStatus('error');
    } finally {
      submitting.current = false;
    }
  };

  return (
    <Modal visible transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onDismiss}>
      <View style={[styles.backdrop, { backgroundColor: p.scrim }]}>
        <Pressable accessibilityRole="button" focusable={false} accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          accessibilityLabel={t('Kapanış penceresini kapat', 'Close completion modal')}
          onPress={onDismiss} style={StyleSheet.absoluteFill} />

        <View accessibilityViewIsModal style={[styles.dialogWrap, THEME_SHADOWS[p.mode].floating]}>
          <BevelBox variant="elevated" backgroundColor={p.surfaceElevated} style={{ borderColor: p.borderSubtle }}>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: Math.max(230, height * 0.87) }}
              contentContainerStyle={styles.inner}>
              <View style={styles.header}>
                <SuccessSignal tint={p.success}>
                  <View style={[styles.medallion, { backgroundColor: p.successSoft, borderColor: p.success }]}>
                    <CheckPixelIcon size={21} color={p.success} />
                  </View>
                </SuccessSignal>
                <View style={styles.headerCopy}>
                  <Text style={[styles.eyebrow, { color: p.inkMuted, fontFamily: FONTS.uiSemiBold }]}>
                    POMODORO
                  </Text>
                  <Text accessibilityRole="header" style={[styles.title, { color: p.ink, fontFamily: FONTS.uiBold }]}>
                    {t('Odak turu tamamlandı', 'Focus session complete')}
                  </Text>
                </View>
              </View>

              <MotionReveal delay={55} duration={185} travel={7} style={[styles.summary, { backgroundColor: p.bgSecondary, borderColor: p.borderSubtle }]}>
                <View style={styles.metrics}>
                  <Text style={[styles.caption, { color: p.inkMuted, fontFamily: FONTS.uiSemiBold }]}>
                    {t('Odak süresi', 'Focus time')}
                  </Text>
                  <Text testID="completed-focus-duration" style={[styles.duration, NUMERIC_TEXT_STYLE, { color: p.ink, fontFamily: FONTS.numericBold }]}>
                    {duration}
                  </Text>
                </View>
                {summary.todoId && summary.todoTitle ? (
                  <View style={[styles.linked, { borderTopColor: p.divider }]}>
                    <View style={styles.metrics}>
                      <Text style={[styles.caption, { color: p.inkMuted, fontFamily: FONTS.uiSemiBold }]}>
                        {t('Bağlı görev', 'Linked task')}
                      </Text>
                      <Text numberOfLines={3} style={[styles.task, { color: p.ink, fontFamily: FONTS.uiSemiBold }]}>
                        {summary.todoTitle}
                      </Text>
                    </View>
                    {completed ? (
                      <Text accessibilityRole="status" accessibilityLiveRegion="polite"
                        style={[styles.caption, { color: p.success, fontFamily: FONTS.uiBold }]}>
                        {t('Görev tamamlandı', 'Task completed')}
                      </Text>
                    ) : (
                      <BevelButton accessibilityRole="button" accessibilityLabel={t('Görevi tamamla', 'Complete task')}
                        accessibilityState={{ busy: saving }} disabled={saving} onPress={() => void completeTask()}
                        backgroundColor={p.surface} pressedBackgroundColor={p.surfaceInteractive}
                        style={styles.linkedButton} contentStyle={styles.smallButton}>
                        <CheckPixelIcon size={14} color={p.success} />
                        <Text style={{ color: p.ink, fontFamily: FONTS.uiSemiBold }}>
                          {saving ? t('Kaydediliyor…', 'Saving…') : t('Görevi tamamla', 'Complete task')}
                        </Text>
                      </BevelButton>
                    )}
                    {taskStatus === 'error' ? (
                      <Text accessibilityRole="alert" accessibilityLiveRegion="polite"
                        style={{ color: p.danger, fontFamily: FONTS.ui }}>
                        {t('Görev kaydedilemedi. Tekrar dene.', 'Could not save the task. Try again.')}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </MotionReveal>

              <MotionReveal delay={110} duration={170} travel={5} style={styles.actions}>
                <Text style={[styles.breakHint, { color: p.inkMuted, fontFamily: FONTS.ui }]}>
                  {t('Mola sen başlatınca başlar.', 'Your break starts when you choose.')}
                </Text>
                <BevelButton accessibilityRole="button" accessibilityLabel={breakLabel}
                  onPress={() => { if (!starting.current) { starting.current = true; onStartBreak(); } }}
                  backgroundColor={p.brand.primary} pressedBackgroundColor={p.brand.primaryPressed}
                  contentStyle={styles.breakButton}>
                  <Text style={{ color: p.brand.onPrimary, fontFamily: FONTS.uiBold, fontSize: 15 }}>{breakLabel}</Text>
                </BevelButton>
                <Pressable accessibilityRole="button" onPress={onDismiss} style={({ pressed }) => [styles.dismiss, { opacity: pressed ? 0.7 : 1 }]}>
                  <Text style={{ color: p.inkMuted, fontFamily: FONTS.uiSemiBold }}>{t('Şimdilik kapat', 'Dismiss for now')}</Text>
                </Pressable>
              </MotionReveal>
            </ScrollView>
          </BevelBox>
        </View>
      </View>
    </Modal>
  );
}

export function FocusCompleteModal({ summary, ...props }: FocusCompleteModalProps) {
  if (!summary) return null;
  return <FocusCompleteContent summary={summary} {...props} />;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
  dialogWrap: { width: '100%', maxWidth: 430 },
  inner: { padding: SPACING.xl, gap: SPACING.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerCopy: { flex: 1, minWidth: 0, gap: 4 },
  medallion: { width: 43, height: 43, borderRadius: RADIUS.lg, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  eyebrow: { fontSize: 10, letterSpacing: 1.1 },
  title: { fontSize: 21, lineHeight: 27 },
  summary: { borderWidth: 1, borderRadius: RADIUS.md, padding: SPACING.md, gap: SPACING.md },
  metrics: { gap: 3 },
  caption: { fontSize: 12, lineHeight: 17 },
  duration: { fontSize: 27, lineHeight: 33 },
  linked: { borderTopWidth: 1, paddingTop: SPACING.sm, gap: SPACING.sm },
  task: { fontSize: 15, lineHeight: 20 },
  linkedButton: { alignSelf: 'flex-start' },
  smallButton: { minHeight: MIN_TOUCH_TARGET, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7 },
  actions: { gap: SPACING.xs },
  breakHint: { fontSize: 13, lineHeight: 18, marginBottom: SPACING.xs },
  breakButton: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center', alignItems: 'center' },
  dismiss: { minHeight: MIN_TOUCH_TARGET, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACING.sm },
});
