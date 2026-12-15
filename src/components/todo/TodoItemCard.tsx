import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  FadeInDown,
  LinearTransition,
  SlideOutRight,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  CheckPixelIcon,
  ClosePixelIcon,
  PlayPixelIcon,
  TrashPixelIcon,
  UndoPixelIcon,
} from '@/components/icons/RetroIcons';
import { getCategoryLabel, getScheduleLabel } from '@/i18n/core';
import { useI18n } from '@/i18n/useI18n';
import {
  GESTURE_THRESHOLDS,
  MOTION_DURATIONS,
  MOTION_SPRINGS,
  useMotionPreference,
} from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import {
  FONTS,
  NUMERIC_TEXT_STYLE,
  RADIUS,
  THEME_SHADOWS,
} from '@/theme/tokens';
import { CATEGORY_MAP, PRIORITY_MAP, type TodoItem } from '@/types/todo';
import { triggerImpactHaptic, triggerSelectHaptic } from '@/utils/haptics';
import { getSubtaskProgress } from '@/utils/todoHelpers';

const SOFT_SWIPE_LIMIT = 116;
const MAX_SWIPE_OFFSET = 164;
const DELETE_EXIT_OFFSET = -440;

interface TodoItemCardProps {
  item: TodoItem;
  onToggle: (id: string) => void;
  onEdit: (item: TodoItem) => void;
  onDelete: (id: string) => void;
  onFocus?: (item: TodoItem) => void;
  onToggleSubtask?: (todoId: string, subtaskId: string) => void;
}

/**
 * Grafit Premium / Sıcak Fildişi yüzey hiyerarşisine sahip, ferah ve parmak takipli
 * yatay kaydırmalı (sağa: Tamamla / Geri Al, sola: Sil) Butino görev satırı.
 */
export function TodoItemCard({
  item,
  onToggle,
  onEdit,
  onDelete,
  onFocus,
  onToggleSubtask,
}: TodoItemCardProps) {
  const { palette, settings } = useAppTheme();
  const { lang, t } = useI18n();
  const { reducedMotion } = useMotionPreference();
  const [subtasksExpanded, setSubtasksExpanded] = useState(false);

  const subtaskProgress = getSubtaskProgress(item);
  const scheduleBadgeLabel =
    item.schedule === 'tomorrow' || item.schedule === 'someday'
      ? getScheduleLabel(item.schedule, lang)
      : null;

  const category = CATEGORY_MAP[item.category];
  const priority = PRIORITY_MAP[item.priority];
  const categoryColor = palette[category.colorKey];
  const priorityColor = palette[priority.colorKey];

  const checkScale = useSharedValue(item.completed ? 1 : 0.85);
  const contentOpacity = useSharedValue(item.completed ? 0.62 : 1);

  const translateX = useSharedValue(0);
  const armedDirection = useSharedValue(0); // -1 = sil, 0 = nötr, 1 = tamamla/geri al
  const isCommittingDelete = useSharedValue(0);
  const didPanActivate = useSharedValue(0);

  useEffect(() => {
    contentOpacity.set(
      withTiming(item.completed ? 0.62 : 1, {
        duration: reducedMotion ? 0 : MOTION_DURATIONS.fast + 20,
      })
    );
    if (item.completed) {
      if (reducedMotion) {
        checkScale.set(1);
      } else {
        checkScale.set(
          withSequence(
            withSpring(1.16, MOTION_SPRINGS.tactile),
            withSpring(1, MOTION_SPRINGS.snappy)
          )
        );
      }
    } else {
      checkScale.set(
        withTiming(0.85, {
          duration: reducedMotion ? 0 : 140,
        })
      );
    }
  }, [item.completed, checkScale, contentOpacity, reducedMotion]);

  const fireThresholdHaptic = useCallback(
    (direction: 'left' | 'right') => {
      if (direction === 'left') {
        void triggerImpactHaptic(settings.hapticsEnabled);
      } else {
        void triggerSelectHaptic(settings.hapticsEnabled);
      }
    },
    [settings.hapticsEnabled]
  );

  const commitSwipeToggle = useCallback(() => {
    onToggle(item.id);
  }, [item.id, onToggle]);

  const commitSwipeDelete = useCallback(() => {
    onDelete(item.id);
  }, [item.id, onDelete]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-14, 14])
        .failOffsetY([-12, 12])
        .onStart(() => {
          'worklet';
          if (isCommittingDelete.get() === 1) return;
          didPanActivate.set(1);
          cancelAnimation(translateX);
          armedDirection.set(0);
        })
        .onUpdate((event) => {
          'worklet';
          if (isCommittingDelete.get() === 1) return;

          const rawX = event.translationX;
          const absX = Math.abs(rawX);
          let nextX = rawX;

          if (absX > SOFT_SWIPE_LIMIT) {
            const extra = (absX - SOFT_SWIPE_LIMIT) * GESTURE_THRESHOLDS.rubberBandFactor;
            nextX = (rawX < 0 ? -1 : 1) * Math.min(MAX_SWIPE_OFFSET, SOFT_SWIPE_LIMIT + extra);
          }

          translateX.set(nextX);

          const threshold = GESTURE_THRESHOLDS.swipeDistance;
          if (nextX >= threshold && armedDirection.get() !== 1) {
            armedDirection.set(1);
            scheduleOnRN(fireThresholdHaptic, 'right');
          } else if (nextX <= -threshold && armedDirection.get() !== -1) {
            armedDirection.set(-1);
            scheduleOnRN(fireThresholdHaptic, 'left');
          } else if (Math.abs(nextX) < threshold - 12 && armedDirection.get() !== 0) {
            armedDirection.set(0);
          }
        })
        .onEnd((event) => {
          'worklet';
          if (isCommittingDelete.get() === 1) return;

          const tx = translateX.get();
          const vx = event.velocityX;
          const threshold = GESTURE_THRESHOLDS.swipeDistance;
          const velocityThreshold = GESTURE_THRESHOLDS.swipeVelocity;

          const shouldDelete =
            (tx <= -threshold && vx <= 260) ||
            (vx <= -velocityThreshold && tx < -36);

          const shouldToggle =
            (tx >= threshold && vx >= -260) ||
            (vx >= velocityThreshold && tx > 36);

          if (shouldDelete) {
            isCommittingDelete.set(1);
            if (reducedMotion) {
              translateX.set(
                withTiming(
                  DELETE_EXIT_OFFSET,
                  { duration: MOTION_DURATIONS.instant },
                  (finished) => {
                    if (finished) {
                      scheduleOnRN(commitSwipeDelete);
                    }
                  }
                )
              );
            } else {
              translateX.set(
                withSpring(
                  DELETE_EXIT_OFFSET,
                  {
                    ...MOTION_SPRINGS.swipeDismiss,
                    velocity: Math.min(vx, -480),
                    overshootClamping: true,
                  },
                  (finished) => {
                    if (finished) {
                      scheduleOnRN(commitSwipeDelete);
                    }
                  }
                )
              );
            }
            return;
          }

          armedDirection.set(0);

          if (shouldToggle) {
            scheduleOnRN(commitSwipeToggle);
          }

          if (reducedMotion) {
            translateX.set(withTiming(0, { duration: MOTION_DURATIONS.instant }));
          } else {
            translateX.set(
              withSpring(0, {
                ...MOTION_SPRINGS.cardReturn,
                velocity: vx,
              })
            );
          }
        })
        .onFinalize((_event, success) => {
          'worklet';
          const wasActive = didPanActivate.get() === 1;
          didPanActivate.set(0);
          if (success || !wasActive || isCommittingDelete.get() === 1) return;
          if (translateX.get() !== 0) {
            armedDirection.set(0);
            translateX.set(
              reducedMotion
                ? withTiming(0, { duration: MOTION_DURATIONS.instant })
                : withSpring(0, MOTION_SPRINGS.cardReturn)
            );
          }
        }),
    [
      armedDirection,
      commitSwipeDelete,
      commitSwipeToggle,
      didPanActivate,
      fireThresholdHaptic,
      isCommittingDelete,
      reducedMotion,
      translateX,
    ]
  );

  const cardSwipeStyle = useAnimatedStyle(() => {
    const tx = translateX.get();
    if (reducedMotion) {
      return {
        transform: [{ translateX: tx }],
      };
    }

    const tiltDeg = interpolate(tx, [-140, 0, 140], [-2, 0, 2], Extrapolation.CLAMP);
    const liftScale = interpolate(Math.abs(tx), [0, 28], [1, 1.015], Extrapolation.CLAMP);

    return {
      transform: [
        { translateX: tx },
        { rotateZ: `${tiltDeg}deg` },
        { scale: liftScale },
      ],
    };
  });

  const rightActionRailStyle = useAnimatedStyle(() => {
    const tx = translateX.get();
    const opacity = interpolate(
      tx,
      [6, 36, GESTURE_THRESHOLDS.swipeDistance],
      [0, 0.82, 1],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  const rightActionBadgeStyle = useAnimatedStyle(() => {
    const tx = translateX.get();
    const scale = reducedMotion
      ? 1
      : interpolate(
          tx,
          [20, GESTURE_THRESHOLDS.swipeDistance, SOFT_SWIPE_LIMIT],
          [0.88, 1.06, 1.02],
          Extrapolation.CLAMP
        );
    return { transform: [{ scale }] };
  });

  const leftDeleteRailStyle = useAnimatedStyle(() => {
    const tx = translateX.get();
    const opacity = interpolate(
      tx,
      [-6, -36, -GESTURE_THRESHOLDS.swipeDistance],
      [0, 0.82, 1],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  const leftDeleteBadgeStyle = useAnimatedStyle(() => {
    const tx = translateX.get();
    const scale = reducedMotion
      ? 1
      : interpolate(
          tx,
          [-20, -GESTURE_THRESHOLDS.swipeDistance, -SOFT_SWIPE_LIMIT],
          [0.88, 1.06, 1.02],
          Extrapolation.CLAMP
        );
    return { transform: [{ scale }] };
  });

  const checkAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.get() }],
  }));

  const bodyAnimStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.get(),
  }));

  // The thin task edge follows the gesture instead of carrying the resting
  // task-priority color into the completion preview.
  const restingPriorityColor = item.completed ? palette.success : priorityColor;
  const priorityEdgeStyle = useAnimatedStyle(() => {
    const distance = translateX.get();
    return {
      backgroundColor: distance > 8 ? palette.success : distance < -8 ? palette.danger : restingPriorityColor,
    };
  }, [palette.danger, palette.success, restingPriorityColor, translateX]);
  const cardShadow = item.completed ? undefined : THEME_SHADOWS[palette.mode].card;

  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeInDown.duration(MOTION_DURATIONS.fast + 20)}
      exiting={reducedMotion ? undefined : SlideOutRight.duration(MOTION_DURATIONS.fast)}
      layout={
        reducedMotion
          ? undefined
          : LinearTransition.springify().damping(18).stiffness(240)
      }
      style={styles.cardMargin}
    >
      <View style={styles.swipeContainer}>
        {/* Arka eylem rayları: yumuşak anlamsal successSoft / dangerSoft tonları */}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.railsLayer]}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.railBase,
              styles.completeRail,
              {
                backgroundColor: palette.successSoft,
                borderColor: palette.success,
              },
              rightActionRailStyle,
            ]}
          >
            <Animated.View style={[styles.railBadge, rightActionBadgeStyle]}>
              {item.completed ? (
                <UndoPixelIcon size={15} color={palette.success} />
              ) : (
                <CheckPixelIcon size={16} color={palette.success} />
              )}
              <Text
                style={[
                  styles.railLabel,
                  { color: palette.success, fontFamily: FONTS.uiBold },
                ]}
              >
                {item.completed ? t('Geri Al', 'Undo') : t('Tamamla', 'Done')}
              </Text>
            </Animated.View>
          </Animated.View>

          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.railBase,
              styles.deleteRail,
              {
                backgroundColor: palette.dangerSoft,
                borderColor: palette.danger,
              },
              leftDeleteRailStyle,
            ]}
          >
            <Animated.View style={[styles.railBadge, leftDeleteBadgeStyle]}>
              <Text
                style={[
                  styles.railLabel,
                  { color: palette.danger, fontFamily: FONTS.uiBold },
                ]}
              >
                {t('Sil', 'Delete')}
              </Text>
              <TrashPixelIcon size={15} color={palette.danger} />
            </Animated.View>
          </Animated.View>
        </View>

        {/* 1:1 parmak takipli rafine editöryal kart yüzeyi */}
        <GestureDetector gesture={panGesture} touchAction="pan-y">
          <Animated.View style={[styles.cardShadowWrap, cardShadow, cardSwipeStyle]}>
            <View
              style={[
                styles.cardSurface,
                {
                  backgroundColor: item.completed ? palette.bgSecondary : palette.surface,
                  borderColor: item.completed ? palette.divider : palette.borderSubtle,
                },
              ]}
            >
              {/* Ölçülü 3px anlamsal öncelik kenar çizgisi */}
              <Animated.View
                testID="task-priority-edge"
                style={[styles.priorityEdge, { opacity: item.completed ? 0.55 : 0.9 }, priorityEdgeStyle]}
              />

              <View style={styles.cardMainColumn}>
                <View style={styles.rowBody}>
                  {/* Ergonomik onay kutusu */}
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.completed }} aria-checked={item.completed}
                    accessibilityLabel={item.title}
                    onPress={() => {
                      void triggerSelectHaptic(settings.hapticsEnabled);
                      onToggle(item.id);
                    }}
                    hitSlop={8}
                    style={({ pressed }) => [styles.checkboxHit, pressed && { backgroundColor: palette.successSoft, borderRadius: RADIUS.sm }]}
                  >
                    <View
                      style={[
                        styles.checkboxOuter,
                        {
                          borderColor: item.completed ? palette.success : palette.borderSubtle,
                          backgroundColor: item.completed ? palette.success : palette.bgSecondary,
                        },
                      ]}
                    >
                      {item.completed ? (
                        <Animated.View style={checkAnimStyle}>
                          <CheckPixelIcon size={14} color={palette.brand.onPrimary} />
                        </Animated.View>
                      ) : null}
                    </View>
                  </Pressable>

                  {/* Görev metni (dokunarak düzenle) */}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t(`Görevi düzenle: ${item.title}`, `Edit task: ${item.title}`)}
                    onPress={() => onEdit(item)}
                    style={({ pressed }) => [styles.textPressable, pressed && { backgroundColor: palette.surfaceInteractive, borderRadius: RADIUS.sm }]}
                  >
                    <Animated.View style={[styles.textBlock, bodyAnimStyle]}>
                      <Text
                        style={[
                          styles.title,
                          {
                            color: item.completed ? palette.inkMuted : palette.ink,
                            fontFamily: FONTS.uiSemiBold,
                            textDecorationLine: item.completed ? 'line-through' : 'none',
                          },
                        ]}
                      >
                        {item.title}
                      </Text>

                      {item.note ? (
                        <Text
                          numberOfLines={2}
                          style={[styles.note, { color: palette.inkMuted, fontFamily: FONTS.ui }]}
                        >
                          {item.note}
                        </Text>
                      ) : null}

                      <View style={styles.microMeta}>
                        <View style={[styles.catDot, { backgroundColor: categoryColor }]} />
                        <Text
                          style={[
                            styles.metaText,
                            { color: palette.inkSubtle, fontFamily: FONTS.uiMedium },
                          ]}
                        >
                          {getCategoryLabel(category.id, lang)}
                        </Text>

                        {scheduleBadgeLabel ? (
                          <View
                            style={[
                              styles.schedulePill,
                              {
                                backgroundColor: palette.surfaceSecondary,
                                borderColor: palette.borderSubtle,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.schedulePillText,
                                { color: palette.inkMuted, fontFamily: FONTS.uiMedium },
                              ]}
                            >
                              {scheduleBadgeLabel}
                            </Text>
                          </View>
                        ) : null}

                        {subtaskProgress.total > 0 ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ expanded: subtasksExpanded }}
                            accessibilityLabel={t(
                              `Alt adımlar: ${subtaskProgress.done}/${subtaskProgress.total}`,
                              `Subtasks: ${subtaskProgress.done}/${subtaskProgress.total}`
                            )}
                            onPress={() => {
                              void triggerSelectHaptic(settings.hapticsEnabled);
                              setSubtasksExpanded((prev) => !prev);
                            }}
                            hitSlop={4}
                            style={({ pressed }) => [
                              styles.subtaskPill,
                              {
                                backgroundColor:
                                  subtaskProgress.done === subtaskProgress.total
                                    ? palette.successSoft
                                    : subtasksExpanded
                                    ? palette.brand.primarySoft
                                    : palette.surfaceSecondary,
                                borderColor:
                                  subtaskProgress.done === subtaskProgress.total
                                    ? palette.success
                                    : subtasksExpanded
                                    ? palette.brand.primaryBorder
                                    : palette.borderSubtle,
                                opacity: pressed ? 0.78 : 1,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.subtaskPillText,
                                NUMERIC_TEXT_STYLE,
                                {
                                  color:
                                    subtaskProgress.done === subtaskProgress.total
                                      ? palette.success
                                      : subtasksExpanded
                                      ? palette.brand.primary
                                      : palette.inkMuted,
                                  fontFamily: FONTS.numeric,
                                },
                              ]}
                            >
                              {`${subtaskProgress.done}/${subtaskProgress.total} ${
                                subtasksExpanded ? '▴' : '▾'
                              }`}
                            </Text>
                          </Pressable>
                        ) : null}

                        {typeof item.pomodoroCount === 'number' && item.pomodoroCount > 0 ? (
                          <View
                            style={[
                              styles.focusPill,
                              {
                                backgroundColor: palette.warningSoft,
                                borderColor: palette.warning,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.focusPillText,
                                NUMERIC_TEXT_STYLE,
                                { color: palette.warning, fontFamily: FONTS.numeric },
                              ]}
                            >
                              {item.pomodoroCount}×
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </Animated.View>
                  </Pressable>

                  {/* Sakin sağ eylemler: Odaklan + Sil (aksan yalnızca birincil CTA'da) */}
                  <View style={styles.rightActions}>
                    {!item.completed && onFocus ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t(
                          'Bu görevde Pomodoro başlat',
                          'Start Pomodoro for this task'
                        )}
                        onPress={() => onFocus(item)}
                        hitSlop={6}
                        style={({ pressed }) => [
                          styles.actionBtn,
                          {
                            backgroundColor: pressed
                              ? palette.surfaceInteractive
                              : palette.surfaceSecondary,
                            borderColor: palette.borderSubtle,
                          },
                        ]}
                      >
                        <PlayPixelIcon size={12} color={palette.inkMuted} />
                      </Pressable>
                    ) : null}

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('Görevi sil', 'Delete task')}
                      onPress={() => onDelete(item.id)}
                      hitSlop={6}
                      style={styles.deleteBtn}
                    >
                      <ClosePixelIcon size={13} color={palette.inkSubtle} />
                    </Pressable>
                  </View>
                </View>

                {subtasksExpanded && item.subtasks && item.subtasks.length > 0 ? (
                  <View
                    style={[
                      styles.subtasksDrawer,
                      {
                        borderTopColor: palette.divider,
                        backgroundColor: palette.bgSecondary,
                      },
                    ]}
                  >
                    {item.subtasks.map((sub) => (
                      <Pressable
                        key={sub.id}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: sub.done }} aria-checked={sub.done}
                        accessibilityLabel={t(`Alt adım: ${sub.title}`, `Subtask: ${sub.title}`)}
                        onPress={() => {
                          void triggerSelectHaptic(settings.hapticsEnabled);
                          onToggleSubtask?.(item.id, sub.id);
                        }}
                        style={({ pressed }) => [
                          styles.subtaskCheckRow,
                          { opacity: pressed ? 0.78 : 1 },
                        ]}
                      >
                        <View
                          style={[
                            styles.subtaskCheckBox,
                            {
                              backgroundColor: sub.done
                                ? palette.success
                                : palette.surface,
                              borderColor: sub.done
                                ? palette.success
                                : palette.borderSubtle,
                            },
                          ]}
                        >
                          {sub.done ? (
                            <CheckPixelIcon size={10} color={palette.brand.onPrimary} />
                          ) : null}
                        </View>
                        <Text
                          style={[
                            styles.subtaskTitle,
                            {
                              color: sub.done ? palette.inkMuted : palette.ink,
                              fontFamily: FONTS.uiMedium,
                              textDecorationLine: sub.done ? 'line-through' : 'none',
                            },
                          ]}
                        >
                          {sub.title}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          </Animated.View>
        </GestureDetector>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cardMargin: {
    marginBottom: 9,
    width: '100%',
    minWidth: 0,
  },
  swipeContainer: {
    position: 'relative',
    width: '100%',
    minWidth: 0,
  },
  railsLayer: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  railBase: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  completeRail: {
    justifyContent: 'flex-start',
  },
  deleteRail: {
    justifyContent: 'flex-end',
  },
  railBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  railLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  cardShadowWrap: {
    width: '100%',
    minWidth: 0,
    borderRadius: RADIUS.md,
  },
  cardSurface: {
    width: '100%',
    minWidth: 0,
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  priorityEdge: {
    width: 3,
    flexShrink: 0,
  },
  cardMainColumn: {
    flex: 1,
    minWidth: 0,
  },
  rowBody: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
    paddingLeft: 13,
    paddingRight: 10,
    paddingVertical: 13,
    gap: 12,
  },
  checkboxHit: {
    paddingVertical: 4,
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkboxOuter: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textPressable: {
    flex: 1,
    minWidth: 0,
  },
  textBlock: {
    minWidth: 0,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 21,
    flexShrink: 1,
  },
  note: {
    fontSize: 12.5,
    fontWeight: '400',
    lineHeight: 18,
    flexShrink: 1,
  },
  microMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  schedulePill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  schedulePillText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  subtaskPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  subtaskPillText: {
    fontSize: 10,
  },
  subtasksDrawer: {
    borderTopWidth: 1,
    paddingLeft: 47,
    paddingRight: 14,
    paddingVertical: 9,
    gap: 7,
  },
  subtaskCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subtaskCheckBox: {
    width: 16,
    height: 16,
    borderWidth: 1.25,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtaskTitle: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
    flex: 1,
  },
  catDot: {
    width: 6,
    height: 6,
    borderRadius: 2,
  },
  metaText: {
    fontSize: 11.5,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  focusPill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  focusPillText: {
    fontSize: 10,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 28,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
