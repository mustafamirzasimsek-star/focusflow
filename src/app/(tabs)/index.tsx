import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConsoleHeader } from '@/components/hud/ConsoleHeader';
import { SlotFilterBar } from '@/components/hud/SlotFilterBar';
import { ChronoHourglassIcon, PlusPixelIcon } from '@/components/icons/RetroIcons';
import { TaskModal } from '@/components/todo/TaskModal';
import { TodoItemCard } from '@/components/todo/TodoItemCard';
import { BevelButton } from '@/components/ui/BevelBox';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/i18n/useI18n';
import { MOTION_DURATIONS } from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, PALETTES, SPACING, THEME_SHADOWS } from '@/theme/tokens';
import type { CategoryId, SortOrder, StatusFilter, TodoItem } from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';
import { filterTodos, sortTodos } from '@/utils/todoHelpers';

const LIGHT_BG = PALETTES.klasik.bg;

export default function TodoTabScreen() {
  const router = useRouter();
  const { palette, settings, themeProgress } = useAppTheme();
  const { t } = useI18n();
  const { user } = useAuth();
  const {
    todos,
    todosLoading,
    stats,
    syncNow,
    addTodo,
    updateTodo,
    toggleTodo,
    toggleSubtask,
    deleteTodo,
    openSettings,
    setFocusedTodoId,
    showToast,
  } = useAppData();

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedSchedule, setSelectedSchedule] = useState<'hepsi' | 'today'>('hepsi');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'hepsi'>('hepsi');
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>('tumu');
  const [sortOrder, setSortOrder] = useState<SortOrder>('oncelik');
  const [refreshing, setRefreshing] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);

  const scrollY = useSharedValue(0);

  const activeDarkBg = palette.isDark ? palette.bg : PALETTES.bios.bg;

  const screenBgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(themeProgress.value, [0, 1], [LIGHT_BG, activeDarkBg]),
  }), [activeDarkBg]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = Math.max(0, event.contentOffset.y);
    },
  });

  const visibleTodos = useMemo(() => {
    const filtered = filterTodos(todos, {
      status: selectedStatus,
      category: selectedCategory,
      schedule: selectedSchedule,
      query,
    });
    return sortTodos(filtered, sortOrder);
  }, [todos, selectedStatus, selectedCategory, selectedSchedule, query, sortOrder]);

  useEffect(() => {
    if (visibleTodos.length === 0) {
      scrollY.value = withTiming(0, { duration: MOTION_DURATIONS.fast });
    }
  }, [visibleTodos.length, scrollY]);

  const statusCounts = useMemo(() => {
    const byCategoryAndQuery = filterTodos(todos, {
      status: 'tumu',
      category: selectedCategory,
      schedule: selectedSchedule,
      query,
    });
    const aktif = byCategoryAndQuery.filter((t) => !t.completed).length;
    const tamamlanan = byCategoryAndQuery.length - aktif;
    return {
      tumu: byCategoryAndQuery.length,
      aktif,
      tamamlanan,
    };
  }, [todos, selectedCategory, selectedSchedule, query]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    selectedSchedule !== 'hepsi' ||
    selectedCategory !== 'hepsi' ||
    selectedStatus !== 'tumu';

  const handleFocusOnTodo = useCallback(
    (item: TodoItem) => {
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      setFocusedTodoId(item.id);
      showToast(t('Odak hedefi seçildi', 'Focus target selected'));
      router.navigate('/pomodoro');
    },
    [settings.hapticsEnabled, settings.soundEnabled, setFocusedTodoId, showToast, router, t]
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    try {
      if (user) {
        await syncNow();
        showToast(t('Bulut eşitlendi', 'Cloud synced'));
      } else {
        await new Promise((resolve) => setTimeout(resolve, 260));
        showToast(t('Liste güncel', 'List up to date'));
      }
    } finally {
      setRefreshing(false);
    }
  }, [user, syncNow, settings.hapticsEnabled, settings.soundEnabled, showToast, t]);

  const shadows = THEME_SHADOWS[palette.mode];

  return (
    <Animated.View style={[styles.safeArea, screenBgStyle]}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.container}>
          <ConsoleHeader
            stats={stats}
            searchOpen={searchOpen}
            scrollY={scrollY}
            onToggleSearch={() => {
              void triggerSelectHaptic(settings.hapticsEnabled);
              void playSoundEffect('click', settings.soundEnabled);
              setSearchOpen((prev) => {
                if (prev) setQuery('');
                return !prev;
              });
            }}
            onOpenSettings={openSettings}
          />

          {!searchOpen && <Pressable accessibilityRole="button"
            accessibilityLabel={t('Geri Sayım ekranını aç', 'Open countdowns')}
            onPress={() => router.push('/countdown')}
            style={({ pressed }) => [styles.countdownShortcut, {
              borderColor: palette.borderSubtle,
              backgroundColor: pressed ? palette.surfaceInteractive : palette.surface,
            }]}>
            <View style={[styles.countdownIcon, { backgroundColor: palette.brand.primarySoft }]}>
              <ChronoHourglassIcon size={17} primaryColor={palette.brand.primary} accentColor={palette.brand.primary} running={false} />
            </View>
            <Text style={[styles.countdownLabel, { color: palette.ink }]}>{t('Geri Sayım', 'Countdowns')}</Text>
            <Text style={[styles.countdownMeta, { color: palette.inkMuted }]}>{t('Sınav · Teslim · Etkinlik', 'Exam · Deadline · Event')}</Text>
          </Pressable>}

          <SlotFilterBar
            searchOpen={searchOpen}
            query={query}
            onChangeQuery={setQuery}
            selectedSchedule={selectedSchedule}
            onToggleTodaySchedule={() =>
              setSelectedSchedule((prev) => (prev === 'today' ? 'hepsi' : 'today'))
            }
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            selectedStatus={selectedStatus}
            onSelectStatus={setSelectedStatus}
            sortOrder={sortOrder}
            onToggleSortOrder={() =>
              setSortOrder((prev) => (prev === 'oncelik' ? 'tarih' : 'oncelik'))
            }
            counts={statusCounts}
          />

          {todosLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="small" color={palette.brand.primary} />
            </View>
          ) : (
            <Animated.FlatList
              data={visibleTodos}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              onScroll={scrollHandler}
              scrollEventThrottle={16}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => {
                    void handleRefresh();
                  }}
                  tintColor={palette.brand.primary}
                  colors={[palette.brand.primary]}
                  progressBackgroundColor={palette.surface}
                />
              }
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <TodoItemCard
                  item={item}
                  onToggle={toggleTodo}
                  onToggleSubtask={toggleSubtask}
                  onFocus={handleFocusOnTodo}
                  onEdit={(todo) => {
                    void triggerSelectHaptic(settings.hapticsEnabled);
                    void playSoundEffect('click', settings.soundEnabled);
                    setEditingTodo(todo);
                    setTaskModalOpen(true);
                  }}
                  onDelete={deleteTodo}
                />
              )}
              ListEmptyComponent={
                todos.length === 0 ? (
                  <EmptyStateCard
                    variant="empty"
                    actionLabel={t('İlk Görevi Ekle', 'Add First Task')}
                    onAction={() => {
                      void triggerSelectHaptic(settings.hapticsEnabled);
                      void playSoundEffect('click', settings.soundEnabled);
                      setEditingTodo(null);
                      setTaskModalOpen(true);
                    }}
                  />
                ) : hasActiveFilters ? (
                  <EmptyStateCard
                    variant="search_empty"
                    actionLabel={t('Filtreyi Sıfırla', 'Reset Filters')}
                    onAction={() => {
                      void triggerSelectHaptic(settings.hapticsEnabled);
                      void playSoundEffect('click', settings.soundEnabled);
                      setQuery('');
                      setSelectedSchedule('hepsi');
                      setSelectedCategory('hepsi');
                      setSelectedStatus('tumu');
                      setSearchOpen(false);
                    }}
                  />
                ) : (
                  <EmptyStateCard
                    variant="all_done"
                    actionLabel={t('Yeni Görev Ekle', 'Add New Task')}
                    onAction={() => {
                      void triggerSelectHaptic(settings.hapticsEnabled);
                      void playSoundEffect('click', settings.soundEnabled);
                      setEditingTodo(null);
                      setTaskModalOpen(true);
                    }}
                  />
                )
              }
            />
          )}

          {/* Başparmak bölgesi tekil Cobalt marka aksiyon tuşu */}
          <View pointerEvents="box-none" style={styles.fabWrapper}>
            <BevelButton
              accessibilityLabel={t('Yeni görev ekle', 'Add new task')}
              onPress={() => {
                void triggerSelectHaptic(settings.hapticsEnabled);
                void playSoundEffect('click', settings.soundEnabled);
                setEditingTodo(null);
                setTaskModalOpen(true);
              }}
              backgroundColor={palette.brand.primary}
              pressedBackgroundColor={palette.brand.primaryPressed}
              style={[shadows.elevated, { borderColor: palette.brand.primaryBorder }]}
              contentStyle={styles.fabContent}
            >
              <PlusPixelIcon size={22} color={palette.brand.onPrimary} />
            </BevelButton>
          </View>

          <TaskModal
            visible={taskModalOpen}
            editingTodo={editingTodo}
            onClose={() => {
              setTaskModalOpen(false);
              setEditingTodo(null);
            }}
            onSave={(payload) => {
              if (editingTodo) {
                updateTodo(editingTodo.id, payload);
              } else {
                addTodo(payload);
              }
              setTaskModalOpen(false);
              setEditingTodo(null);
            }}
          />
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  countdownShortcut: { marginHorizontal: 12, marginBottom: 5, minHeight: 44, borderWidth: 1,
    borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 7, gap: 7 },
  countdownIcon: { width: 28, height: 28, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  countdownLabel: { fontFamily: FONTS.uiBold, fontWeight: '700', fontSize: 14, flex: 1 },
  countdownMeta: { fontFamily: FONTS.ui, fontSize: 12, flexShrink: 1 },
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    width: '100%',
    minWidth: 0,
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    overflow: 'hidden',
  },
  listContent: {
    paddingTop: 2,
    paddingBottom: 92,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabWrapper: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: 16,
    zIndex: 50,
  },
  fabContent: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
