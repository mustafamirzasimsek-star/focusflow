import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConsoleHeader } from '@/components/hud/ConsoleHeader';
import { SlotFilterBar } from '@/components/hud/SlotFilterBar';
import { MemoryCardIcon, PlusPixelIcon } from '@/components/icons/RetroIcons';
import { TaskModal } from '@/components/todo/TaskModal';
import { TodoItemCard } from '@/components/todo/TodoItemCard';
import { BevelBox, BevelButton } from '@/components/ui/BevelBox';
import { useAppData } from '@/context/AppDataContext';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
import type { CategoryId, SortOrder, StatusFilter, TodoItem } from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';
import { filterTodos, sortTodos } from '@/utils/todoHelpers';

export default function TodoTabScreen() {
  const router = useRouter();
  const { palette, settings } = useAppTheme();
  const {
    todos,
    todosLoading,
    stats,
    addTodo,
    updateTodo,
    toggleTodo,
    deleteTodo,
    openSettings,
    setFocusedTodoId,
    showToast,
  } = useAppData();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'hepsi'>('hepsi');
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>('tumu');
  const [sortOrder, setSortOrder] = useState<SortOrder>('oncelik');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);

  const visibleTodos = useMemo(() => {
    const filtered = filterTodos(todos, {
      status: selectedStatus,
      category: selectedCategory,
      query,
    });
    return sortTodos(filtered, sortOrder);
  }, [todos, selectedStatus, selectedCategory, query, sortOrder]);

  const statusCounts = useMemo(() => {
    const byCategoryAndQuery = filterTodos(todos, {
      status: 'tumu',
      category: selectedCategory,
      query,
    });
    const aktif = byCategoryAndQuery.filter((t) => !t.completed).length;
    const tamamlanan = byCategoryAndQuery.length - aktif;
    return {
      tumu: byCategoryAndQuery.length,
      aktif,
      tamamlanan,
    };
  }, [todos, selectedCategory, query]);

  const hasActiveFilters =
    query.trim().length > 0 || selectedCategory !== 'hepsi' || selectedStatus !== 'tumu';

  const handleFocusOnTodo = (item: TodoItem) => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setFocusedTodoId(item.id);
    showToast('ODAK HEDEFİ SEÇİLDİ');
    router.navigate('/pomodoro');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.bg }]} edges={['top']}>
      <View style={styles.container}>
        <ConsoleHeader stats={stats} onOpenSettings={openSettings} />

        <SlotFilterBar
          query={query}
          onChangeQuery={setQuery}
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
            <ActivityIndicator size="small" color={palette.primary} />
            <Text style={[styles.loadingText, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
              BELLEK KARTI OKUNUYOR...
            </Text>
          </View>
        ) : (
          <FlatList
            data={visibleTodos}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TodoItemCard
                item={item}
                onToggle={toggleTodo}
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
              <BevelBox backgroundColor={palette.surface} innerStyle={styles.emptyBox}>
                <MemoryCardIcon size={28} color={palette.inkMuted} />
                <Text style={[styles.emptyTitle, { color: palette.ink, fontFamily: FONTS.displayBold }]}>
                  {todos.length === 0 ? 'BELLEK KARTI BOŞ' : 'EŞLEŞEN GÖREV YOK'}
                </Text>
                <Text style={[styles.emptyDesc, { color: palette.inkMuted, fontFamily: FONTS.mono }]}>
                  {todos.length === 0
                    ? 'Sağ alttaki + tuşuna basarak ilk görevini kaydedebilirsin.'
                    : 'Arama metnini veya seçili kategori slotunu değiştirerek tekrar dene.'}
                </Text>

                {hasActiveFilters && todos.length > 0 ? (
                  <BevelButton
                    onPress={() => {
                      void triggerSelectHaptic(settings.hapticsEnabled);
                      void playSoundEffect('click', settings.soundEnabled);
                      setQuery('');
                      setSelectedCategory('hepsi');
                      setSelectedStatus('tumu');
                    }}
                    backgroundColor={palette.primarySoft}
                    style={styles.resetFilterBtn}
                    contentStyle={styles.resetFilterContent}
                  >
                    <Text
                      style={[
                        styles.resetFilterText,
                        { color: palette.primary, fontFamily: FONTS.displayBold },
                      ]}
                    >
                      FİLTRELERİ SIFIRLA
                    </Text>
                  </BevelButton>
                ) : null}
              </BevelBox>
            }
          />
        )}

        {/* Yüzen PS1 Ekleme Tuşu */}
        <View pointerEvents="box-none" style={styles.fabWrapper}>
          <BevelButton
            accessibilityLabel="Yeni görev ekle"
            onPress={() => {
              void triggerSelectHaptic(settings.hapticsEnabled);
              void playSoundEffect('click', settings.soundEnabled);
              setEditingTodo(null);
              setTaskModalOpen(true);
            }}
            backgroundColor={palette.primary}
            pressedBackgroundColor={palette.primary}
            contentStyle={styles.fabContent}
          >
            <PlusPixelIcon size={22} color={palette.primaryText} />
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
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  listContent: {
    paddingBottom: 92,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 15,
    letterSpacing: 0.6,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
    gap: 8,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 16,
    letterSpacing: 0.6,
    marginTop: 4,
  },
  emptyDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  resetFilterBtn: {
    marginTop: 8,
  },
  resetFilterContent: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  resetFilterText: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
  fabWrapper: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: 16,
    zIndex: 50,
  },
  fabContent: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
