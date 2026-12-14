import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { ClosePixelIcon, SearchPixelIcon } from '@/components/icons/RetroIcons';
import { getCategoryLabel } from '@/i18n/core';
import { useI18n } from '@/i18n/useI18n';
import { MOTION_DURATIONS, MOTION_SPRINGS, useMotionPreference } from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, NUMERIC_TEXT_STYLE, RADIUS, SPACING, THEME_SHADOWS } from '@/theme/tokens';
import { CATEGORY_LIST, type CategoryId, type SortOrder, type StatusFilter } from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';

interface SlotFilterBarProps {
  searchOpen: boolean;
  query: string;
  onChangeQuery: (value: string) => void;
  selectedSchedule: 'hepsi' | 'today';
  onToggleTodaySchedule: () => void;
  selectedCategory: CategoryId | 'hepsi';
  onSelectCategory: (category: CategoryId | 'hepsi') => void;
  selectedStatus: StatusFilter;
  onSelectStatus: (status: StatusFilter) => void;
  sortOrder: SortOrder;
  onToggleSortOrder: () => void;
  counts: {
    tumu: number;
    aktif: number;
    tamamlanan: number;
  };
}

const STATUS_TABS: { id: StatusFilter; labelTr: string; labelEn: string }[] = [
  { id: 'tumu', labelTr: 'Tümü', labelEn: 'All' },
  { id: 'aktif', labelTr: 'Aktif', labelEn: 'Active' },
  { id: 'tamamlanan', labelTr: 'Biten', labelEn: 'Done' },
];

export function SlotFilterBar({
  searchOpen,
  query,
  onChangeQuery,
  selectedSchedule,
  onToggleTodaySchedule,
  selectedCategory,
  onSelectCategory,
  selectedStatus,
  onSelectStatus,
  sortOrder,
  onToggleSortOrder,
  counts,
}: SlotFilterBarProps) {
  const { palette, settings } = useAppTheme();
  const { lang, t } = useI18n();
  const { reducedMotion } = useMotionPreference();
  const [searchFocused, setSearchFocused] = useState(false);
  const indicatorIndex = useSharedValue(0);

  useEffect(() => {
    const idx = Math.max(
      0,
      STATUS_TABS.findIndex((t) => t.id === selectedStatus)
    );
    indicatorIndex.value = reducedMotion
      ? withTiming(idx, { duration: 0 })
      : withSpring(idx, MOTION_SPRINGS.snappy);
  }, [selectedStatus, reducedMotion, indicatorIndex]);

  const indicatorStyle = useAnimatedStyle(() => ({
    left: `${indicatorIndex.value * (100 / 3)}%`,
  }));

  const handleTodayPress = () => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    onToggleTodaySchedule();
  };

  const handleCategoryPress = (category: CategoryId | 'hepsi') => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    onSelectCategory(category);
  };

  const handleStatusPress = (status: StatusFilter) => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    onSelectStatus(status);
  };

  const handleSortPress = () => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    onToggleSortOrder();
  };

  const showSearchRow = searchOpen || query.length > 0;
  const cardShadow = THEME_SHADOWS[palette.mode].card;

  return (
    <View style={styles.wrapper}>
      {/* İhtiyaç halinde açılan arama ve sıralama satırı */}
      {showSearchRow ? (
        <Animated.View
          entering={reducedMotion ? undefined : FadeIn.duration(MOTION_DURATIONS.fast)}
          style={styles.topSearchRow}
        >
          <View
            style={[
              styles.searchRow,
              {
                backgroundColor: palette.bgSecondary,
                borderColor: searchFocused ? palette.brand.primary : palette.borderSubtle,
              },
            ]}
          >
            <SearchPixelIcon
              size={15}
              color={searchFocused ? palette.brand.primary : palette.inkMuted}
            />
            <TextInput
              value={query}
              onChangeText={onChangeQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder={t('Ara...', 'Search...')}
              placeholderTextColor={palette.inkSubtle}
              autoFocus={searchOpen}
              style={[styles.searchInput, { color: palette.ink, fontFamily: FONTS.mono }]}
              returnKeyType="search"
            />
            {query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Aramayı temizle', 'Clear search')}
                onPress={() => onChangeQuery('')}
                hitSlop={8}
                style={styles.clearBtn}
              >
                <ClosePixelIcon size={12} color={palette.inkMuted} />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Sıralamayı değiştir', 'Change sort order')}
            onPress={handleSortPress}
            style={({ pressed }) => [
              styles.sortBtn,
              {
                backgroundColor: pressed ? palette.surfaceInteractive : palette.surface,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            <Text style={[styles.sortText, { color: palette.inkMuted, fontFamily: FONTS.uiSemiBold }]}>
              {sortOrder === 'oncelik' ? t('Öncelik', 'Priority') : t('Yeni', 'Newest')}
            </Text>
          </Pressable>
        </Animated.View>
      ) : null}

      {/* Durum sekmeleri (mat zemin + yükseltilmiş aktif kapsül + tabular sayılar) */}
      <View
        style={[
          styles.tabsOuter,
          {
            backgroundColor: palette.bgSecondary,
            borderColor: palette.borderSubtle,
          },
        ]}
      >
        <View style={styles.tabsTrack}>
          <Animated.View
            style={[
              styles.activeIndicator,
              cardShadow,
              indicatorStyle,
              {
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.borderSubtle,
              },
            ]}
          />

          {STATUS_TABS.map((tab) => {
            const isSelected = selectedStatus === tab.id;
            const count = counts[tab.id];
            const tabLabel = t(tab.labelTr, tab.labelEn);
            return (
              <Pressable
                key={tab.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={
                  count > 0 ? t(`${tabLabel}, ${count} görev`, `${tabLabel}, ${count} tasks`) : tabLabel
                }
                onPress={() => handleStatusPress(tab.id)}
                style={styles.tabItem}
              >
                <View style={styles.tabLabelRow}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.tabLabel,
                      {
                        color: isSelected ? palette.ink : palette.inkMuted,
                        fontFamily: isSelected ? FONTS.uiBold : FONTS.uiSemiBold,
                        fontWeight: isSelected ? '700' : '600',
                      },
                    ]}
                  >
                    {tabLabel}
                  </Text>
                  {count > 0 ? (
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.tabCount,
                        NUMERIC_TEXT_STYLE,
                        {
                          color: isSelected ? palette.brand.primary : palette.inkMuted,
                          fontFamily: FONTS.numeric,
                        },
                      ]}
                    >
                      · {count}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Bugün hızlı filtresi + dengeli kategori çipleri */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selectedSchedule === 'today' }}
          accessibilityLabel={t('Yalnızca bugünkü görevleri göster', 'Show today tasks only')}
          onPress={handleTodayPress}
          style={[
            styles.categoryChip,
            {
              backgroundColor:
                selectedSchedule === 'today' ? palette.brand.primarySoft : palette.surface,
              borderColor:
                selectedSchedule === 'today' ? palette.brand.primary : palette.borderSubtle,
            },
          ]}
        >
          <View
            style={[
              styles.todayDot,
              {
                backgroundColor:
                  selectedSchedule === 'today' ? palette.brand.primary : palette.inkSubtle,
              },
            ]}
          />
          <Text
            style={[
              styles.categoryText,
              {
                color: selectedSchedule === 'today' ? palette.brand.primary : palette.inkMuted,
                fontFamily: selectedSchedule === 'today' ? FONTS.uiBold : FONTS.uiSemiBold,
                fontWeight: selectedSchedule === 'today' ? '700' : '600',
              },
            ]}
          >
            {t('Bugün', 'Today')}
          </Text>
        </Pressable>

        <View style={[styles.chipDivider, { backgroundColor: palette.divider }]} />

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selectedCategory === 'hepsi' }}
          onPress={() => handleCategoryPress('hepsi')}
          style={[
            styles.categoryChip,
            {
              backgroundColor:
                selectedCategory === 'hepsi' ? palette.brand.primarySoft : palette.surface,
              borderColor:
                selectedCategory === 'hepsi' ? palette.brand.primaryBorder : palette.borderSubtle,
            },
          ]}
        >
          <Text
            style={[
              styles.categoryText,
              {
                color: selectedCategory === 'hepsi' ? palette.brand.primary : palette.inkMuted,
                fontFamily: selectedCategory === 'hepsi' ? FONTS.uiBold : FONTS.uiSemiBold,
                fontWeight: selectedCategory === 'hepsi' ? '700' : '600',
              },
            ]}
          >
            {t('Hepsi', 'All')}
          </Text>
        </Pressable>

        {CATEGORY_LIST.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const accent = cat.colorKey === 'primary' ? palette.brand.primary : palette[cat.colorKey];
          const softBg =
            cat.colorKey === 'primary'
              ? palette.brand.primarySoft
              : (palette[`${cat.colorKey}Soft` as keyof typeof palette] as string);
          const selectedBorder =
            cat.colorKey === 'primary' ? palette.brand.primaryBorder : accent;

          return (
            <Pressable
              key={cat.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => handleCategoryPress(cat.id)}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: isSelected ? softBg : palette.surface,
                  borderColor: isSelected ? selectedBorder : palette.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.slotDot,
                  { backgroundColor: accent, opacity: isSelected ? 1 : 0.72 },
                ]}
              />
              <Text
                style={[
                  styles.categoryText,
                  {
                    color: isSelected ? accent : palette.inkMuted,
                    fontFamily: isSelected ? FONTS.uiBold : FONTS.uiSemiBold,
                    fontWeight: isSelected ? '700' : '600',
                  },
                ]}
              >
                {getCategoryLabel(cat.id, lang)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  topSearchRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  sortBtn: {
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  searchRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 11,
    paddingVertical: 6,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  clearBtn: {
    padding: 4,
  },
  tabsOuter: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 3,
  },
  tabsTrack: {
    flexDirection: 'row',
    position: 'relative',
    height: 34,
    overflow: 'hidden',
  },
  activeIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '33.3333%',
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  tabLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 13,
    letterSpacing: 0.1,
  },
  tabCount: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  categoryScroll: {
    gap: 6,
    paddingVertical: 1,
    alignItems: 'center',
  },
  chipDivider: {
    width: 1,
    height: 16,
    marginHorizontal: 2,
  },
  todayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  slotDot: {
    width: 6,
    height: 6,
    borderRadius: 1.5,
  },
  categoryText: {
    fontSize: 12,
    letterSpacing: 0.1,
  },
});
