import React, { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CheckPixelIcon,
  ClosePixelIcon,
  CursorTriangleIcon,
  EditPixelIcon,
  PlusPixelIcon,
} from '@/components/icons/RetroIcons';
import { BevelButton } from '@/components/ui/BevelBox';
import { InteractiveBottomSheet } from '@/components/ui/InteractiveBottomSheet';
import { useMotionPreference } from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, NUMERIC_TEXT_STYLE, RADIUS, SPACING } from '@/theme/tokens';
import {
  CATEGORY_LIST,
  PRIORITY_LIST,
  SCHEDULE_LIST,
  type CategoryId,
  type PriorityLevel,
  type TodoItem,
  type TodoSchedule,
  type TodoSubtask,
} from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';

export interface TaskPayload {
  title: string;
  note?: string;
  category: CategoryId;
  priority: PriorityLevel;
  schedule?: TodoSchedule;
  subtasks?: TodoSubtask[];
}

interface TaskModalProps {
  visible: boolean;
  editingTodo: TodoItem | null;
  onClose: () => void;
  onSave: (payload: TaskPayload) => void;
}

function TaskForm({
  visible,
  editingTodo,
  onClose,
  onSave,
}: {
  visible: boolean;
  editingTodo: TodoItem | null;
  onClose: () => void;
  onSave: (payload: TaskPayload) => void;
}) {
  const { palette, settings } = useAppTheme();
  const { reducedMotion } = useMotionPreference();
  const titleInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [title, setTitle] = useState(editingTodo?.title ?? '');
  const [note, setNote] = useState(editingTodo?.note ?? '');
  const [category, setCategory] = useState<CategoryId>(editingTodo?.category ?? 'genel');
  const [priority, setPriority] = useState<PriorityLevel>(editingTodo?.priority ?? 'orta');
  const [schedule, setSchedule] = useState<TodoSchedule>(editingTodo?.schedule ?? 'today');
  const [subtasks, setSubtasks] = useState<TodoSubtask[]>(editingTodo?.subtasks ?? []);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<'title' | 'note' | 'subtask' | null>(null);

  useEffect(() => {
    if (!visible) return;
    const delay = reducedMotion ? 60 : 280;
    const timer = setTimeout(() => {
      const node = titleInputRef.current as
        | (ComponentRef<typeof TextInput> & {
            focus?: (options?: { preventScroll?: boolean }) => void;
          })
        | null;
      if (!node) return;
      if (Platform.OS === 'web') {
        node.focus?.({ preventScroll: true });
      } else {
        node.focus();
      }
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [reducedMotion, visible]);

  const handleAddSubtask = () => {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setSubtasks((prev) => [
      ...prev,
      {
        id: `sub-${Date.now()}-${prev.length + 1}`,
        title: trimmed,
        done: false,
      },
    ]);
    setNewSubtaskTitle('');
  };

  const handleToggleDraftSubtask = (subId: string) => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    setSubtasks((prev) =>
      prev.map((s) => (s.id === subId ? { ...s, done: !s.done } : s))
    );
  };

  const handleRemoveSubtask = (subId: string) => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    setSubtasks((prev) => prev.filter((s) => s.id !== subId));
  };

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Bir görev başlığı yaz.');
      return;
    }

    const pendingSub = newSubtaskTitle.trim();
    const finalSubtasks = pendingSub
      ? [
          ...subtasks,
          {
            id: `sub-${Date.now()}-${subtasks.length + 1}`,
            title: pendingSub,
            done: false,
          },
        ]
      : subtasks;

    onSave({
      title: trimmed,
      note: note.trim() ? note.trim() : undefined,
      category,
      priority,
      schedule,
      subtasks: finalSubtasks.length > 0 ? finalSubtasks : undefined,
    });
  };

  const titleBorderColor = error
    ? palette.danger
    : focusedField === 'title'
    ? palette.brand.primary
    : palette.borderSubtle;

  const noteBorderColor =
    focusedField === 'note' ? palette.brand.primary : palette.borderSubtle;

  const subtaskBorderColor =
    focusedField === 'subtask' ? palette.brand.primary : palette.borderSubtle;

  const completedSubtaskCount = subtasks.filter((s) => s.done).length;

  return (
    <ScrollView
      bounces={false}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.formBody}
    >
      <View style={styles.fieldGroup}>
        <View
          style={[
            styles.inputShell,
            {
              backgroundColor: palette.bgSecondary,
              borderColor: titleBorderColor,
            },
          ]}
        >
          <TextInput
            ref={titleInputRef}
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (error) setError(null);
            }}
            onFocus={() => setFocusedField('title')}
            onBlur={() => setFocusedField((prev) => (prev === 'title' ? null : prev))}
            placeholder="Ne yapılacak?"
            placeholderTextColor={palette.inkSubtle}
            maxLength={120}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            accessibilityLabel="Görev başlığı"
            style={[
              styles.input,
              Platform.OS === 'web' && styles.webInput,
              { color: palette.ink, fontFamily: FONTS.uiSemiBold, fontWeight: '600' },
            ]}
          />
        </View>
        {error ? (
          <Text style={[styles.errorText, { color: palette.danger, fontFamily: FONTS.uiMedium }]}>
            {error}
          </Text>
        ) : null}
      </View>

      <View
        style={[
          styles.inputShell,
          {
            backgroundColor: palette.bgSecondary,
            borderColor: noteBorderColor,
          },
        ]}
      >
        <TextInput
          value={note}
          onChangeText={setNote}
          onFocus={() => setFocusedField('note')}
          onBlur={() => setFocusedField((prev) => (prev === 'note' ? null : prev))}
          placeholder="Not (isteğe bağlı)"
          placeholderTextColor={palette.inkSubtle}
          multiline
          numberOfLines={2}
          maxLength={240}
          accessibilityLabel="Görev notu"
          style={[
            styles.input,
            styles.noteInput,
            Platform.OS === 'web' && styles.webInput,
            { color: palette.ink, fontFamily: FONTS.ui },
          ]}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.uiSemiBold }]}>
          Kategori
        </Text>
        <View style={styles.optionGrid}>
          {CATEGORY_LIST.map((cat) => {
            const selected = category === cat.id;
            const accent = palette[cat.colorKey];
            const softBg = palette[`${cat.colorKey}Soft` as keyof typeof palette] as string;
            return (
              <Pressable
                key={cat.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`Kategori: ${cat.label}`}
                onPress={() => {
                  void triggerSelectHaptic(settings.hapticsEnabled);
                  void playSoundEffect('click', settings.soundEnabled);
                  setCategory(cat.id);
                }}
                style={({ pressed }) => [
                  styles.optionChip,
                  {
                    backgroundColor: selected
                      ? softBg
                      : pressed
                      ? palette.surfaceInteractive
                      : palette.surfaceSecondary,
                    borderColor: selected ? accent : palette.borderSubtle,
                  },
                ]}
              >
                {selected ? (
                  <CursorTriangleIcon size={7} color={accent} />
                ) : (
                  <View style={[styles.dot, { backgroundColor: accent }]} />
                )}
                <Text
                  style={[
                    styles.optionText,
                    {
                      color: selected ? accent : palette.inkMuted,
                      fontFamily: selected ? FONTS.uiSemiBold : FONTS.uiMedium,
                      fontWeight: selected ? '600' : '500',
                    },
                  ]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.uiSemiBold }]}>
          Öncelik
        </Text>
        <View style={styles.priorityRow}>
          {PRIORITY_LIST.map((prio) => {
            const selected = priority === prio.id;
            const accent = palette[prio.colorKey];
            return (
              <Pressable
                key={prio.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`Öncelik: ${prio.label}`}
                onPress={() => {
                  void triggerSelectHaptic(settings.hapticsEnabled);
                  void playSoundEffect('click', settings.soundEnabled);
                  setPriority(prio.id);
                }}
                style={({ pressed }) => [
                  styles.priorityChip,
                  {
                    backgroundColor: selected
                      ? palette.surfaceInteractive
                      : pressed
                      ? palette.surfaceInteractive
                      : palette.surfaceSecondary,
                    borderColor: selected ? accent : palette.borderSubtle,
                  },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: accent }]} />
                <Text
                  style={[
                    styles.optionText,
                    {
                      color: selected ? palette.ink : palette.inkMuted,
                      fontFamily: selected ? FONTS.uiSemiBold : FONTS.uiMedium,
                      fontWeight: selected ? '600' : '500',
                    },
                  ]}
                >
                  {prio.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.uiSemiBold }]}>
          Zaman
        </Text>
        <View style={styles.priorityRow}>
          {SCHEDULE_LIST.map((item) => {
            const selected = schedule === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`Zaman: ${item.label}`}
                onPress={() => {
                  void triggerSelectHaptic(settings.hapticsEnabled);
                  void playSoundEffect('click', settings.soundEnabled);
                  setSchedule(item.id);
                }}
                style={({ pressed }) => [
                  styles.priorityChip,
                  {
                    backgroundColor: selected
                      ? palette.brand.primarySoft
                      : pressed
                      ? palette.surfaceInteractive
                      : palette.surfaceSecondary,
                    borderColor: selected
                      ? palette.brand.primaryBorder
                      : palette.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    {
                      color: selected ? palette.brand.primary : palette.inkMuted,
                      fontFamily: selected ? FONTS.uiSemiBold : FONTS.uiMedium,
                      fontWeight: selected ? '600' : '500',
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <View style={styles.subtaskHeaderRow}>
          <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.uiSemiBold }]}>
            Alt Adımlar
          </Text>
          {subtasks.length > 0 ? (
            <Text
              style={[
                styles.subtaskCountLabel,
                NUMERIC_TEXT_STYLE,
                { color: palette.inkSubtle, fontFamily: FONTS.numeric },
              ]}
            >
              {`${completedSubtaskCount}/${subtasks.length}`}
            </Text>
          ) : null}
        </View>

        {subtasks.length > 0 ? (
          <View
            style={[
              styles.subtaskListBox,
              {
                backgroundColor: palette.bgSecondary,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            {subtasks.map((sub, idx) => (
              <View
                key={sub.id}
                style={[
                  styles.subtaskRow,
                  idx > 0
                    ? { borderTopWidth: 1, borderTopColor: palette.divider }
                    : undefined,
                ]}
              >
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: sub.done }}
                  accessibilityLabel={sub.title}
                  onPress={() => handleToggleDraftSubtask(sub.id)}
                  style={styles.subtaskCheckHit}
                >
                  <View
                    style={[
                      styles.subtaskCheckbox,
                      {
                        backgroundColor: sub.done ? palette.success : palette.surface,
                        borderColor: sub.done ? palette.success : palette.borderSubtle,
                      },
                    ]}
                  >
                    {sub.done ? (
                      <CheckPixelIcon size={10} color={palette.brand.onPrimary} />
                    ) : null}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.subtaskRowTitle,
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

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Alt adımı sil: ${sub.title}`}
                  onPress={() => handleRemoveSubtask(sub.id)}
                  hitSlop={6}
                  style={styles.subtaskRemoveBtn}
                >
                  <ClosePixelIcon size={11} color={palette.inkSubtle} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.subtaskAddRow}>
          <View
            style={[
              styles.inputShell,
              styles.subtaskInputShell,
              {
                backgroundColor: palette.bgSecondary,
                borderColor: subtaskBorderColor,
              },
            ]}
          >
            <TextInput
              value={newSubtaskTitle}
              onChangeText={setNewSubtaskTitle}
              onFocus={() => setFocusedField('subtask')}
              onBlur={() =>
                setFocusedField((prev) => (prev === 'subtask' ? null : prev))
              }
              placeholder="Alt adım ekle..."
              placeholderTextColor={palette.inkSubtle}
              maxLength={80}
              returnKeyType="done"
              onSubmitEditing={handleAddSubtask}
              accessibilityLabel="Yeni alt adım"
              style={[
                styles.subtaskInput,
                Platform.OS === 'web' && styles.webInput,
                { color: palette.ink, fontFamily: FONTS.ui },
              ]}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Alt adım ekle"
            onPress={handleAddSubtask}
            style={({ pressed }) => [
              styles.subtaskAddBtn,
              {
                backgroundColor: newSubtaskTitle.trim()
                  ? palette.brand.primarySoft
                  : palette.surfaceSecondary,
                borderColor: newSubtaskTitle.trim()
                  ? palette.brand.primaryBorder
                  : palette.borderSubtle,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <PlusPixelIcon
              size={14}
              color={
                newSubtaskTitle.trim() ? palette.brand.primary : palette.inkMuted
              }
            />
          </Pressable>
        </View>
      </View>

      <View style={[styles.footerButtons, { borderTopColor: palette.borderSubtle }]}>
        <BevelButton
          accessibilityRole="button"
          accessibilityLabel="Vazgeç"
          onPress={onClose}
          backgroundColor={palette.surfaceSecondary}
          pressedBackgroundColor={palette.surfaceInteractive}
          style={styles.flexBtn}
          contentStyle={styles.actionBtnContent}
        >
          <Text
            style={[styles.btnText, { color: palette.inkMuted, fontFamily: FONTS.uiBold }]}
          >
            Vazgeç
          </Text>
        </BevelButton>

        <BevelButton
          accessibilityRole="button"
          accessibilityLabel="Görevi kaydet"
          onPress={handleSubmit}
          backgroundColor={palette.brand.primary}
          pressedBackgroundColor={palette.brand.primaryPressed}
          style={styles.flexBtn}
          contentStyle={styles.actionBtnContent}
        >
          <Text
            style={[
              styles.btnText,
              { color: palette.brand.onPrimary, fontFamily: FONTS.uiBold },
            ]}
          >
            Kaydet
          </Text>
        </BevelButton>
      </View>
    </ScrollView>
  );
}

export function TaskModal({ visible, editingTodo, onClose, onSave }: TaskModalProps) {
  const { palette } = useAppTheme();

  const [prevVisible, setPrevVisible] = useState(visible);
  const [sessionTodo, setSessionTodo] = useState<TodoItem | null>(editingTodo);
  const [sessionId, setSessionId] = useState(0);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setSessionTodo(editingTodo);
      setSessionId((n) => n + 1);
    }
  }

  const modalTitle = sessionTodo ? 'Görevi Düzenle' : 'Yeni Görev';

  return (
    <InteractiveBottomSheet
      visible={visible}
      onClose={onClose}
      title={modalTitle}
      headerIcon={
        sessionTodo ? (
          <EditPixelIcon size={14} color={palette.inkMuted} />
        ) : (
          <PlusPixelIcon size={14} color={palette.inkMuted} />
        )
      }
      maxWidth={460}
    >
      <TaskForm
        key={`${sessionTodo?.id ?? 'new-task'}-${sessionId}`}
        visible={visible}
        editingTodo={sessionTodo}
        onClose={onClose}
        onSave={onSave}
      />
    </InteractiveBottomSheet>
  );
}

const styles = StyleSheet.create({
  formBody: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  fieldGroup: {
    gap: 7,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  inputShell: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  input: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  webInput: {
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  noteInput: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  errorText: {
    fontSize: 12,
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 2,
  },
  optionText: {
    fontSize: 12,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  subtaskHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subtaskCountLabel: {
    fontSize: 11,
  },
  subtaskListBox: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
  },
  subtaskCheckHit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subtaskCheckbox: {
    width: 16,
    height: 16,
    borderWidth: 1.25,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtaskRowTitle: {
    fontSize: 12,
    flex: 1,
  },
  subtaskRemoveBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtaskAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subtaskInputShell: {
    flex: 1,
  },
  subtaskInput: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 12.5,
  },
  subtaskAddBtn: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  flexBtn: {
    flex: 1,
  },
  actionBtnContent: {
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
