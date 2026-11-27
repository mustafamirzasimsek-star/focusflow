import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { ClosePixelIcon, CursorTriangleIcon, SearchPixelIcon } from '@/components/icons/RetroIcons';
import { BevelBox } from '@/components/ui/BevelBox';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
import { CATEGORY_LIST, type CategoryId, type SortOrder, type StatusFilter } from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';

interface SlotFilterBarProps {
  query: string;
  onChangeQuery: (value: string) => void;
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

const STATUS_TABS: { id: StatusFilter; label: string }[] = [
  { id: 'tumu', label: 'Tümü' },
  { id: 'aktif', label: 'Aktif' },
  { id: 'tamamlanan', label: 'Biten' },
];

export function SlotFilterBar({
  query,
  onChangeQuery,
  selectedCategory,
  onSelectCategory,
  selectedStatus,
  onSelectStatus,
  sortOrder,
  onToggleSortOrder,
  counts,
}: SlotFilterBarProps) {
  const { palette, settings } = useAppTheme();
  const [tabsWidth, setTabsWidth] = useState(0);
  const indicatorIndex = useSharedValue(0);

  useEffect(() => {
    const idx = STATUS_TABS.findIndex((t) => t.id === selectedStatus);
    indicatorIndex.value = withSpring(Math.max(0, idx), {
      damping: 18,
      stiffness: 260,
    });
  }, [selectedStatus, indicatorIndex]);

  const tabWidth = tabsWidth > 0 ? tabsWidth / STATUS_TABS.length : 0;

  const indicatorStyle = useAnimatedStyle(() => ({
    width: tabWidth,
    transform: [{ translateX: indicatorIndex.value * tabWidth }],
  }));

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

  return (
    <View style={styles.wrapper}>
      {/* Arama alanı + kompakt sıralama anahtarı */}
      <View style={styles.topSearchRow}>
        <BevelBox
          variant="inset"
          backgroundColor={palette.surfaceAlt}
          style={styles.searchBoxFlex}
          innerStyle={styles.searchRow}
        >
          <SearchPixelIcon size={16} color={palette.inkMuted} />
          <TextInput
            value={query}
            onChangeText={onChangeQuery}
            placeholder="Görev veya notlarda ara..."
            placeholderTextColor={palette.inkSubtle}
            style={[styles.searchInput, { color: palette.ink, fontFamily: FONTS.mono }]}
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <Pressable
              accessibilityLabel="Aramayı temizle"
              onPress={() => onChangeQuery('')}
              hitSlop={8}
              style={styles.clearBtn}
            >
              <ClosePixelIcon size={13} color={palette.inkMuted} />
            </Pressable>
          ) : null}
        </BevelBox>

        <Pressable
          accessibilityLabel="Sıralamayı değiştir"
          onPress={handleSortPress}
          style={[
            styles.sortBtn,
            { backgroundColor: palette.surface, borderColor: palette.bevelDark },
          ]}
        >
          <Text style={[styles.sortText, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
            {sortOrder === 'oncelik' ? 'ÖNCELİK' : 'EN YENİ'}
          </Text>
        </Pressable>
      </View>

      {/* Kategori yuvaları */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        <Pressable
          onPress={() => handleCategoryPress('hepsi')}
          style={[
            styles.categoryChip,
            {
              backgroundColor:
                selectedCategory === 'hepsi' ? palette.primarySoft : palette.surface,
              borderColor:
                selectedCategory === 'hepsi' ? palette.primary : palette.bevelDark,
            },
          ]}
        >
          {selectedCategory === 'hepsi' ? (
            <CursorTriangleIcon size={8} color={palette.primary} />
          ) : null}
          <Text
            style={[
              styles.categoryText,
              {
                color: selectedCategory === 'hepsi' ? palette.primary : palette.inkMuted,
                fontFamily: FONTS.display,
              },
            ]}
          >
            HEPSİ
          </Text>
        </Pressable>

        {CATEGORY_LIST.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const accent = palette[cat.colorKey];
          const softBg = palette[`${cat.colorKey}Soft` as keyof typeof palette] as string;

          return (
            <Pressable
              key={cat.id}
              onPress={() => handleCategoryPress(cat.id)}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: isSelected ? softBg : palette.surface,
                  borderColor: isSelected ? accent : palette.bevelDark,
                },
              ]}
            >
              <View style={[styles.slotDot, { backgroundColor: accent }]} />
              <Text
                style={[
                  styles.categoryText,
                  {
                    color: isSelected ? accent : palette.inkMuted,
                    fontFamily: FONTS.display,
                  },
                ]}
              >
                {cat.label.toLocaleUpperCase('tr-TR')}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Durum sekmeleri (kayan imleçli) */}
      <BevelBox variant="inset" backgroundColor={palette.surfaceAlt} innerStyle={styles.tabsOuter}>
        <View
          style={styles.tabsTrack}
          onLayout={(e) => setTabsWidth(e.nativeEvent.layout.width)}
        >
          {tabWidth > 0 ? (
            <Animated.View
              style={[
                styles.activeIndicator,
                indicatorStyle,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.bevelOutline,
                },
              ]}
            />
          ) : null}

          {STATUS_TABS.map((tab) => {
            const isSelected = selectedStatus === tab.id;
            const count = counts[tab.id];
            return (
              <Pressable
                key={tab.id}
                onPress={() => handleStatusPress(tab.id)}
                style={styles.tabItem}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: isSelected ? palette.ink : palette.inkMuted,
                      fontFamily: isSelected ? FONTS.displayBold : FONTS.display,
                    },
                  ]}
                >
                  {tab.label} ({count})
                </Text>
              </Pressable>
            );
          })}
        </View>
      </BevelBox>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  topSearchRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  searchBoxFlex: {
    flex: 1,
  },
  sortBtn: {
    paddingHorizontal: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortText: {
    fontSize: 12,
    letterSpacing: 0.4,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 4,
  },
  clearBtn: {
    padding: 4,
  },
  categoryScroll: {
    gap: 6,
    paddingVertical: 2,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1.5,
  },
  slotDot: {
    width: 7,
    height: 7,
  },
  categoryText: {
    fontSize: 13,
    letterSpacing: 0.4,
  },
  tabsOuter: {
    padding: 3,
  },
  tabsTrack: {
    flexDirection: 'row',
    position: 'relative',
    height: 34,
  },
  activeIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderWidth: 1.5,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 13,
    letterSpacing: 0.3,
  },
});
