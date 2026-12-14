import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, View } from 'react-native';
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
import { PlusPixelIcon } from '@/components/icons/RetroIcons';
import { TaskModal } from '@/components/todo/TaskModal';
import { TodoItemCard } from '@/components/todo/TodoItemCard';
import { BevelButton } from '@/components/ui/BevelBox';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { MOTION_DURATIONS } from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { PALETTES, SPACING, THEME_SHADOWS } from '@/theme/tokens';
import type { CategoryId, SortOrder, StatusFilter, TodoItem } from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';
import { filterTodos, sortTodos } from '@/utils/todoHelpers';

const LIGHT_BG = PALETTES.klasik.bg;

export default function TodoTabScreen() {
  const router = useRouter();
  const { palette, settings, themeProgress } = useAppTheme();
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
      showToast('Odak hedefi seçildi');
      router.navigate('/pomodoro');
    },
    [settings.hapticsEnabled, settings.soundEnabled, setFocusedTodoId, showToast, router]
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    try {
      if (user) {
        await syncNow();
        showToast('Bulut eşitlendi');
      } else {
        await new Promise((resolve) => setTimeout(resolve, 260));
        showToast('Liste güncel');
      }
    } finally {
      setRefreshing(false);
    }
  }, [user, syncNow, settings.hapticsEnabled, settings.soundEnabled, showToast]);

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
                    actionLabel="İlk Görevi Ekle"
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
                    actionLabel="Filtreyi Sıfırla"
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
                    actionLabel="Yeni Görev Ekle"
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
              accessibilityLabel="Yeni görev ekle"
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
