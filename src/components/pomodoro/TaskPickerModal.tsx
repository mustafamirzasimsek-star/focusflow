import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  ClosePixelIcon,
  CursorTriangleIcon,
  MemoryCardIcon,
} from '@/components/icons/RetroIcons';
import { BevelBox, BevelButton } from '@/components/ui/BevelBox';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
import { CATEGORY_MAP, type TodoItem } from '@/types/todo';

interface TaskPickerModalProps {
  visible: boolean;
  todos: TodoItem[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onClose: () => void;
}

export function TaskPickerModal({
  visible,
  todos,
  selectedId,
  onSelect,
  onClose,
}: TaskPickerModalProps) {
  const { palette } = useAppTheme();
  const activeTodos = todos.filter((t) => !t.completed);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={styles.dialogWrapper}>
          <BevelBox backgroundColor={palette.surface} innerStyle={styles.dialogInner}>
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
                  ODAK GÖREVİ SEÇ
                </Text>
              </View>

              <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
                <ClosePixelIcon size={15} color={palette.primaryText} />
              </Pressable>
            </View>

            <ScrollView style={styles.listScroll} contentContainerStyle={styles.listBody}>
              {activeTodos.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={[styles.emptyText, { color: palette.inkMuted, fontFamily: FONTS.mono }]}>
                    Aktif görev bulunmuyor. İstersen görev seçmeden de odak sayacını başlatabilirsin.
                  </Text>
                </View>
              ) : (
                activeTodos.map((item) => {
                  const isSelected = item.id === selectedId;
                  const cat = CATEGORY_MAP[item.category];
                  const accent = palette[cat.colorKey];

                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        onSelect(item.id);
                        onClose();
                      }}
                      style={[
                        styles.itemRow,
                        {
                          backgroundColor: isSelected ? palette.primarySoft : palette.surfaceAlt,
                          borderColor: isSelected ? palette.primary : palette.bevelDark,
                        },
                      ]}
                    >
                      <View style={styles.itemLeft}>
                        {isSelected ? (
                          <CursorTriangleIcon size={9} color={palette.primary} />
                        ) : (
                          <View style={[styles.dot, { backgroundColor: accent }]} />
                        )}
                        <View style={styles.itemTextWrap}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.itemTitle,
                              { color: palette.ink, fontFamily: FONTS.monoSemiBold },
                            ]}
                          >
                            {item.title}
                          </Text>
                          <Text
                            style={[
                              styles.itemMeta,
                              { color: palette.inkMuted, fontFamily: FONTS.display },
                            ]}
                          >
                            {cat.slotCode} · {cat.label.toLocaleUpperCase('tr-TR')}
                            {item.pomodoroCount ? ` · ${item.pomodoroCount}× ODAK` : ''}
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            {selectedId ? (
              <View style={styles.footer}>
                <BevelButton
                  onPress={() => {
                    onSelect(null);
                    onClose();
                  }}
                  contentStyle={styles.clearBtn}
                >
                  <Text style={[styles.clearText, { color: palette.inkMuted, fontFamily: FONTS.displayBold }]}>
                    GÖREV BAĞLANTISINI KALDIR
                  </Text>
                </BevelButton>
              </View>
            ) : null}
          </BevelBox>
        </View>
      </View>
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
    maxWidth: 440,
    alignSelf: 'center',
    maxHeight: '78%',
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
    fontSize: 15,
    letterSpacing: 0.7,
  },
  closeBtn: {
    padding: 4,
  },
  listScroll: {
    maxHeight: 320,
  },
  listBody: {
    padding: SPACING.md,
    gap: 8,
  },
  emptyBox: {
    padding: 16,
  },
  emptyText: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  itemRow: {
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 8,
    height: 8,
  },
  itemTextWrap: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    fontSize: 13,
  },
  itemMeta: {
    fontSize: 11,
    letterSpacing: 0.4,
  },
  footer: {
    padding: SPACING.md,
    paddingTop: 0,
  },
  clearBtn: {
    paddingVertical: 9,
    alignItems: 'center',
  },
  clearText: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
});
