import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  LinearTransition,
  SlideOutRight,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  CheckPixelIcon,
  EditPixelIcon,
  PlayPixelIcon,
  TrashPixelIcon,
} from '@/components/icons/RetroIcons';
import { BevelBox } from '@/components/ui/BevelBox';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
import { CATEGORY_MAP, PRIORITY_MAP, type TodoItem } from '@/types/todo';
import { formatRelativeTimeTr } from '@/utils/todoHelpers';

interface TodoItemCardProps {
  item: TodoItem;
  onToggle: (id: string) => void;
  onEdit: (item: TodoItem) => void;
  onDelete: (id: string) => void;
  onFocus?: (item: TodoItem) => void;
}

export function TodoItemCard({ item, onToggle, onEdit, onDelete, onFocus }: TodoItemCardProps) {
  const { palette } = useAppTheme();

  const category = CATEGORY_MAP[item.category];
  const priority = PRIORITY_MAP[item.priority];
  const categoryColor = palette[category.colorKey];
  const categorySoft = palette[`${category.colorKey}Soft` as keyof typeof palette] as string;
  const priorityColor = palette[priority.colorKey];

  const checkScale = useSharedValue(item.completed ? 1 : 0.85);
  const contentOpacity = useSharedValue(item.completed ? 0.62 : 1);

  useEffect(() => {
    contentOpacity.value = withTiming(item.completed ? 0.62 : 1, { duration: 180 });
    if (item.completed) {
      checkScale.value = withSequence(
        withSpring(1.16, { damping: 10, stiffness: 320 }),
        withSpring(1, { damping: 14, stiffness: 280 })
      );
    } else {
      checkScale.value = withTiming(0.85, { duration: 140 });
    }
  }, [item.completed, checkScale, contentOpacity]);

  const checkAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const bodyAnimStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      exiting={SlideOutRight.duration(180)}
      layout={LinearTransition.springify().damping(18).stiffness(240)}
      style={styles.cardMargin}
    >
      <BevelBox
        backgroundColor={item.completed ? palette.surfaceAlt : palette.surface}
        innerStyle={styles.cardInner}
      >
        {/* Sol öncelik şeridi */}
        <View
          style={[
            styles.priorityStripe,
            { backgroundColor: item.completed ? palette.success : priorityColor },
          ]}
        />

        <View style={styles.mainContent}>
          <View style={styles.topRow}>
            {/* Onay kutusu + görev metni */}
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.completed }}
              onPress={() => onToggle(item.id)}
              style={styles.toggleHitArea}
            >
              <View
                style={[
                  styles.checkboxOuter,
                  {
                    borderColor: item.completed ? palette.success : palette.bevelOutline,
                    backgroundColor: item.completed ? palette.success : palette.surfaceAlt,
                  },
                ]}
              >
                {item.completed ? (
                  <Animated.View style={checkAnimStyle}>
                    <CheckPixelIcon size={15} color={palette.primaryText} />
                  </Animated.View>
                ) : null}
              </View>

              <Animated.View style={[styles.textBlock, bodyAnimStyle]}>
                <Text
                  style={[
                    styles.title,
                    {
                      color: palette.ink,
                      fontFamily: FONTS.monoSemiBold,
                      textDecorationLine: item.completed ? 'line-through' : 'none',
                    },
                  ]}
                >
                  {item.title}
                </Text>
                {item.note ? (
                  <Text
                    style={[
                      styles.note,
                      {
                        color: palette.inkMuted,
                        fontFamily: FONTS.mono,
                      },
                    ]}
                  >
                    {item.note}
                  </Text>
                ) : null}
              </Animated.View>
            </Pressable>
          </View>

          {/* Alt meta ve eylem şeridi */}
          <View style={styles.metaRow}>
            <View style={styles.badges}>
              <View
                style={[
                  styles.categoryBadge,
                  { backgroundColor: categorySoft, borderColor: categoryColor },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    { color: categoryColor, fontFamily: FONTS.display },
                  ]}
                >
                  {category.slotCode} · {category.label.toLocaleUpperCase('tr-TR')}
                </Text>
              </View>

              {/* 3 kademeli öncelik barları */}
              <View style={styles.priorityBars} accessibilityLabel={`Öncelik: ${priority.label}`}>
                {[1, 2, 3].map((bar) => (
                  <View
                    key={bar}
                    style={[
                      styles.priorityBar,
                      {
                        height: 4 + bar * 2.5,
                        backgroundColor:
                          bar <= priority.bars ? priorityColor : palette.bevelDark,
                        opacity: bar <= priority.bars ? 1 : 0.35,
                      },
                    ]}
                  />
                ))}
              </View>

              {typeof item.pomodoroCount === 'number' && item.pomodoroCount > 0 ? (
                <View
                  style={[
                    styles.focusCountBadge,
                    { backgroundColor: palette.warningSoft, borderColor: palette.warning },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      { color: palette.warning, fontFamily: FONTS.displayBold },
                    ]}
                  >
                    {item.pomodoroCount}× ODAK
                  </Text>
                </View>
              ) : null}

              {item.completed ? (
                <View
                  style={[
                    styles.doneBadge,
                    { backgroundColor: palette.successSoft, borderColor: palette.success },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      { color: palette.success, fontFamily: FONTS.displayBold },
                    ]}
                  >
                    TAMAM
                  </Text>
                </View>
              ) : (
                <Text
                  style={[
                    styles.timeText,
                    { color: palette.inkSubtle, fontFamily: FONTS.mono },
                  ]}
                >
                  {formatRelativeTimeTr(item.createdAt)}
                </Text>
              )}
            </View>

            <View style={styles.cardActions}>
              {!item.completed && onFocus ? (
                <Pressable
                  accessibilityLabel="Bu görevde Pomodoro başlat"
                  onPress={() => onFocus(item)}
                  hitSlop={6}
                  style={[
                    styles.miniBtn,
                    { backgroundColor: palette.primarySoft, borderColor: palette.primary },
                  ]}
                >
                  <PlayPixelIcon size={13} color={palette.primary} />
                </Pressable>
              ) : null}

              <Pressable
                accessibilityLabel="Görevi düzenle"
                onPress={() => onEdit(item)}
                hitSlop={6}
                style={[
                  styles.miniBtn,
                  { backgroundColor: palette.surfaceAlt, borderColor: palette.bevelDark },
                ]}
              >
                <EditPixelIcon size={14} color={palette.ink} />
              </Pressable>

              <Pressable
                accessibilityLabel="Görevi sil"
                onPress={() => onDelete(item.id)}
                hitSlop={6}
                style={[
                  styles.miniBtn,
                  { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                ]}
              >
                <TrashPixelIcon size={14} color={palette.danger} />
              </Pressable>
            </View>
          </View>
        </View>
      </BevelBox>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cardMargin: {
    marginBottom: 10,
  },
  cardInner: {
    flexDirection: 'row',
  },
  priorityStripe: {
    width: 5,
  },
  mainContent: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  toggleHitArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkboxOuter: {
    width: 24,
    height: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  textBlock: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 14,
    lineHeight: 20,
  },
  note: {
    fontSize: 12,
    lineHeight: 17,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingLeft: 36,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
  },
  categoryBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
  },
  doneBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
  },
  focusCountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    letterSpacing: 0.4,
  },
  priorityBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 12,
  },
  priorityBar: {
    width: 3,
  },
  timeText: {
    fontSize: 11,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniBtn: {
    width: 28,
    height: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
