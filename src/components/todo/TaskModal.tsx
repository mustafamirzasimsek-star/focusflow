import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ClosePixelIcon, CursorTriangleIcon, MemoryCardIcon } from '@/components/icons/RetroIcons';
import { BevelBox, BevelButton } from '@/components/ui/BevelBox';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
import {
  CATEGORY_LIST,
  PRIORITY_LIST,
  type CategoryId,
  type PriorityLevel,
  type TodoItem,
} from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';

interface TaskPayload {
  title: string;
  note?: string;
  category: CategoryId;
  priority: PriorityLevel;
}

interface TaskModalProps {
  visible: boolean;
  editingTodo: TodoItem | null;
  onClose: () => void;
  onSave: (payload: TaskPayload) => void;
}

function TaskForm({
  editingTodo,
  onClose,
  onSave,
}: {
  editingTodo: TodoItem | null;
  onClose: () => void;
  onSave: (payload: TaskPayload) => void;
}) {
  const { palette, settings } = useAppTheme();
  const [title, setTitle] = useState(editingTodo?.title ?? '');
  const [note, setNote] = useState(editingTodo?.note ?? '');
  const [category, setCategory] = useState<CategoryId>(editingTodo?.category ?? 'genel');
  const [priority, setPriority] = useState<PriorityLevel>(editingTodo?.priority ?? 'orta');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Lütfen bir görev başlığı yazın.');
      return;
    }

    onSave({
      title: trimmed,
      note: note.trim() ? note.trim() : undefined,
      category,
      priority,
    });
  };

  return (
    <BevelBox backgroundColor={palette.surface} innerStyle={styles.dialogInner}>
      {/* Başlık çubuğu */}
      <View
        style={[
          styles.headerBar,
          { backgroundColor: palette.primary, borderBottomColor: palette.bevelOutline },
        ]}
      >
        <View style={styles.headerLeft}>
          <MemoryCardIcon size={16} color={palette.primaryText} />
          <Text
            style={[
              styles.headerTitle,
              { color: palette.primaryText, fontFamily: FONTS.displayBold },
            ]}
          >
            {editingTodo ? 'GÖREVİ DÜZENLE' : 'YENİ GÖREV KAYDI'}
          </Text>
        </View>

        <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
          <ClosePixelIcon size={15} color={palette.primaryText} />
        </Pressable>
      </View>

      <ScrollView
        bounces={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.formBody}
      >
        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
            GÖREV BAŞLIĞI
          </Text>
          <BevelBox variant="inset" backgroundColor={palette.surfaceAlt}>
            <TextInput
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                if (error) setError(null);
              }}
              placeholder="Örn: Haftalık raporu tamamla"
              placeholderTextColor={palette.inkSubtle}
              autoFocus
              maxLength={120}
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              style={[styles.input, { color: palette.ink, fontFamily: FONTS.monoMedium }]}
            />
          </BevelBox>
          {error ? (
            <Text style={[styles.errorText, { color: palette.danger, fontFamily: FONTS.mono }]}>
              {error}
            </Text>
          ) : null}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
            KISA NOT (İSTEĞE BAĞLI)
          </Text>
          <BevelBox variant="inset" backgroundColor={palette.surfaceAlt}>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Detay veya hatırlatma ekle..."
              placeholderTextColor={palette.inkSubtle}
              multiline
              numberOfLines={3}
              maxLength={240}
              style={[
                styles.input,
                styles.noteInput,
                { color: palette.ink, fontFamily: FONTS.mono },
              ]}
            />
          </BevelBox>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
            KATEGORİ SLOTU
          </Text>
          <View style={styles.optionGrid}>
            {CATEGORY_LIST.map((cat) => {
              const selected = category === cat.id;
              const accent = palette[cat.colorKey];
              const softBg = palette[`${cat.colorKey}Soft` as keyof typeof palette] as string;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    void triggerSelectHaptic(settings.hapticsEnabled);
                    setCategory(cat.id);
                  }}
                  style={[
                    styles.optionChip,
                    {
                      backgroundColor: selected ? softBg : palette.surfaceAlt,
                      borderColor: selected ? accent : palette.bevelDark,
                    },
                  ]}
                >
                  {selected ? <CursorTriangleIcon size={8} color={accent} /> : null}
                  <Text
                    style={[
                      styles.optionText,
                      {
                        color: selected ? accent : palette.inkMuted,
                        fontFamily: FONTS.display,
                      },
                    ]}
                  >
                    {cat.slotCode} · {cat.label.toLocaleUpperCase('tr-TR')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
            ÖNCELİK SEVİYESİ
          </Text>
          <View style={styles.priorityRow}>
            {PRIORITY_LIST.map((prio) => {
              const selected = priority === prio.id;
              const accent = palette[prio.colorKey];
              return (
                <Pressable
                  key={prio.id}
                  onPress={() => {
                    void triggerSelectHaptic(settings.hapticsEnabled);
                    setPriority(prio.id);
                  }}
                  style={[
                    styles.priorityChip,
                    {
                      backgroundColor: selected ? palette.surface : palette.surfaceAlt,
                      borderColor: selected ? accent : palette.bevelDark,
                    },
                  ]}
                >
                  <View style={styles.barsMini}>
                    {[1, 2, 3].map((b) => (
                      <View
                        key={b}
                        style={{
                          width: 3,
                          height: 4 + b * 2,
                          backgroundColor: b <= prio.bars ? accent : palette.bevelDark,
                          opacity: b <= prio.bars ? 1 : 0.35,
                        }}
                      />
                    ))}
                  </View>
                  <Text
                    style={[
                      styles.optionText,
                      {
                        color: selected ? palette.ink : palette.inkMuted,
                        fontFamily: FONTS.display,
                      },
                    ]}
                  >
                    {prio.label.toLocaleUpperCase('tr-TR')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.footerButtons}>
          <BevelButton
            onPress={onClose}
            style={styles.flexBtn}
            contentStyle={styles.actionBtnContent}
          >
            <Text
              style={[styles.btnText, { color: palette.inkMuted, fontFamily: FONTS.displayBold }]}
            >
              VAZGEÇ
            </Text>
          </BevelButton>

          <BevelButton
            onPress={handleSubmit}
            backgroundColor={palette.primary}
            pressedBackgroundColor={palette.primary}
            style={styles.flexBtn}
            contentStyle={styles.actionBtnContent}
          >
            <Text
              style={[
                styles.btnText,
                { color: palette.primaryText, fontFamily: FONTS.displayBold },
              ]}
            >
              KARTA KAYDET
            </Text>
          </BevelButton>
        </View>
      </ScrollView>
    </BevelBox>
  );
}

export function TaskModal({ visible, editingTodo, onClose, onSave }: TaskModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={styles.dialogWrapper}>
          {visible ? (
            <TaskForm
              key={editingTodo?.id ?? 'new-task'}
              editingTodo={editingTodo}
              onClose={onClose}
              onSave={onSave}
            />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 14, 24, 0.55)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  dialogWrapper: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  dialogInner: {
    overflow: 'hidden',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1.5,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    letterSpacing: 0.7,
  },
  closeBtn: {
    padding: 4,
  },
  formBody: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
  input: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
  },
  noteInput: {
    minHeight: 68,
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
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1.5,
  },
  optionText: {
    fontSize: 13,
    letterSpacing: 0.4,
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
    paddingVertical: 8,
    borderWidth: 1.5,
  },
  barsMini: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 11,
  },
  footerButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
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
    letterSpacing: 0.6,
  },
});
