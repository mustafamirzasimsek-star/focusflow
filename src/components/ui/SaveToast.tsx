import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { MemoryCardIcon, UndoPixelIcon } from '@/components/icons/RetroIcons';
import { BevelBox } from '@/components/ui/BevelBox';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS } from '@/theme/tokens';

export interface ToastState {
  id: number;
  message: string;
  canUndo?: boolean;
}

interface SaveToastProps {
  toast: ToastState | null;
  onUndo?: () => void;
  hasFab?: boolean;
}

export function SaveToast({ toast, onUndo, hasFab = false }: SaveToastProps) {
  const { palette } = useAppTheme();

  if (!toast) return null;

  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      exiting={FadeOutDown.duration(160)}
      pointerEvents="box-none"
      style={[styles.wrapper, { right: hasFab ? 88 : 16 }]}
    >
      <BevelBox backgroundColor={palette.surface} innerStyle={styles.inner}>
        <View style={styles.left}>
          <MemoryCardIcon size={16} color={palette.primary} />
          <Text
            numberOfLines={1}
            style={[styles.message, { color: palette.ink, fontFamily: FONTS.monoMedium }]}
          >
            {toast.message}
          </Text>
        </View>

        {toast.canUndo && onUndo ? (
          <Pressable
            onPress={onUndo}
            style={[styles.undoBtn, { backgroundColor: palette.primarySoft, borderColor: palette.primary }]}
          >
            <UndoPixelIcon size={13} color={palette.primary} />
            <Text
              style={[styles.undoText, { color: palette.primary, fontFamily: FONTS.displayBold }]}
            >
              GERİ AL
            </Text>
          </Pressable>
        ) : null}
      </BevelBox>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    bottom: 16,
    zIndex: 40,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  message: {
    fontSize: 12,
    flexShrink: 1,
  },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
  },
  undoText: {
    fontSize: 12,
    letterSpacing: 0.4,
  },
});
