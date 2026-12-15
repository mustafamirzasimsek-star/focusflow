import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useI18n } from '@/i18n/useI18n';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, NUMERIC_TEXT_STYLE, RADIUS } from '@/theme/tokens';
import { isGameOver2048, newGame2048, playMove2048, type Direction2048 } from '@/utils/game2048';

const BEST_SCORE_KEY = '@butino/2048/best_v1';
const arrows: { direction: Direction2048; symbol: string; tr: string; en: string }[] = [
  { direction: 'left', symbol: '←', tr: 'Sola', en: 'Move left' },
  { direction: 'up', symbol: '↑', tr: 'Yukarı', en: 'Move up' },
  { direction: 'down', symbol: '↓', tr: 'Aşağı', en: 'Move down' },
  { direction: 'right', symbol: '→', tr: 'Sağa', en: 'Move right' },
];

export function Game2048Modal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { palette } = useAppTheme();
  const { t } = useI18n();
  const { width, height } = useWindowDimensions();
  const [state, setState] = useState(() => ({ game: newGame2048(), best: 0 }));
  const { game, best } = state;
  const [bestLoaded, setBestLoaded] = useState(false);
  const over = isGameOver2048(game.board);
  const won = game.board.some((tile) => tile >= 2048);
  const boardSize = Math.min(312, Math.max(192, width - 72), Math.max(192, height - 320));
  const bestScore = Math.max(best, game.score);

  useEffect(() => {
    if (!visible || bestLoaded) return;
    let active = true;
    void AsyncStorage.getItem(BEST_SCORE_KEY).then((value) => {
      const stored = Number(value);
      if (active && Number.isSafeInteger(stored) && stored >= 0) {
        setState((current) => ({ ...current, best: Math.max(current.best, stored) }));
      }
    }).catch(() => undefined).finally(() => { if (active) setBestLoaded(true); });
    return () => { active = false; };
  }, [visible, bestLoaded]);

  useEffect(() => {
    if (!bestLoaded || best === 0) return;
    void AsyncStorage.setItem(BEST_SCORE_KEY, String(best)).catch(() => undefined);
  }, [best, bestLoaded]);

  const move = useCallback((direction: Direction2048) => {
    // Replaying a React updater must not pick a different random tile.
    const position = Math.random();
    const value = Math.random();
    setState((current) => {
      let pick = 0;
      const next = playMove2048(current.game, direction, () => pick++ === 0 ? position : value);
      if (next === current.game) return current;
      return { game: next, best: Math.max(next.score, current.best) };
    });
  }, []);

  const swipe = useMemo(() => Gesture.Pan()
    .minDistance(16)
    .runOnJS(true)
    .onEnd(({ translationX, translationY }) => {
      if (Math.max(Math.abs(translationX), Math.abs(translationY)) < 22) return;
      move(Math.abs(translationX) > Math.abs(translationY)
        ? translationX < 0 ? 'left' : 'right'
        : translationY < 0 ? 'up' : 'down');
    }), [move]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;
    const keyDirections: Record<string, Direction2048> = {
      ArrowLeft: 'left', ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'right',
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') { onClose(); return; }
      const direction = keyDirections[event.key];
      if (!direction) return;
      event.preventDefault();
      move(direction);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [move, onClose, visible]);

  if (!visible) return null;
  const badgeStyle = [styles.score, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }];
  const scores = [
    { name: t('Puan', 'Score'), value: game.score, id: '2048-score' },
    { name: t('Rekor', 'Best'), value: bestScore, id: '2048-best' },
  ];
  const notice = over ? t('Hamle kalmadı. İstersen yeniden başla.', 'No moves left. Start a new game anytime.')
    : won ? t('2048’e ulaştın! İstersen devam et.', 'You reached 2048! Keep going if you like.')
    : t('Kaydır ya da yön tuşlarını kullan.', 'Swipe or use the arrow keys.');

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <GestureHandlerRootView accessibilityViewIsModal style={[styles.overlay, { backgroundColor: palette.scrim }]}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={[styles.panel, { backgroundColor: palette.bg, borderColor: palette.borderSubtle }]}>
            <View style={styles.header}>
              <View style={styles.heading}>
                <Text style={[styles.kicker, { color: palette.inkMuted, fontFamily: FONTS.monoSemiBold }]}>{t('MOLA OYUNU', 'BREAK GAME')}</Text>
                <Text accessibilityRole="header" style={[styles.title, { color: palette.ink, fontFamily: FONTS.displayBold }]}>2048</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t('2048’i kapat', 'Close 2048')}
                onPress={onClose} style={({ pressed }) => [styles.close, { borderColor: palette.borderSubtle, backgroundColor: pressed ? palette.surfaceInteractive : palette.surface }]}>
                <Text style={[styles.closeText, { color: palette.ink }]}>×</Text>
              </Pressable>
            </View>

            <View style={styles.scoreRow}>
              {scores.map(({ name, value, id }) => (
                <View key={id} style={badgeStyle}>
                  <Text style={[styles.scoreLabel, { color: palette.inkMuted }]}>{name}</Text>
                  <Text testID={id} style={[styles.scoreValue, NUMERIC_TEXT_STYLE, { color: palette.ink, fontFamily: FONTS.numericBold }]}>{value}</Text>
                </View>
              ))}
            </View>

            <GestureDetector gesture={swipe} touchAction="none">
              <View testID="2048-board" style={[styles.board, { width: boardSize, height: boardSize, backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
                {[0, 1, 2, 3].map((row) => (
                  <View key={row} style={styles.boardRow}>
                    {game.board.slice(row * 4, row * 4 + 4).map((value, column) => {
                      const strong = value >= 32;
                      const color = strong ? palette.brand.primary : value >= 8 ? palette.brand.primarySoft
                        : value ? palette.surfaceElevated : palette.bgSecondary;
                      return (
                        <View key={column} testID={'2048-cell-' + (row * 4 + column)}
                          style={[styles.tile, { backgroundColor: color, borderColor: strong ? palette.brand.primaryBorder : palette.borderSubtle }]}>
                          {value ? <Text style={[styles.number, NUMERIC_TEXT_STYLE, { fontSize: value > 999 ? 17 : 23, color: strong ? palette.brand.onPrimary : palette.ink, fontFamily: FONTS.numericBold }]}>{value}</Text> : null}
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            </GestureDetector>

            <Text accessibilityLiveRegion="polite" style={[styles.tip, { color: won || over ? palette.ink : palette.inkMuted }]}>{notice}</Text>
            <View style={styles.controls}>
              {arrows.map(({ direction, symbol, tr, en }) => (
                <Pressable key={direction} accessibilityRole="button" accessibilityLabel={t(tr, en)} disabled={over}
                  onPress={() => move(direction)}
                  style={({ pressed }) => [styles.control, { opacity: over ? 0.45 : 1, backgroundColor: pressed ? palette.surfaceInteractive : palette.surface, borderColor: palette.borderSubtle }]}>
                  <Text style={[styles.controlText, { color: palette.ink }]}>{symbol}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable accessibilityRole="button" onPress={() => {
              const fresh = newGame2048();
              setState((current) => ({ ...current, game: fresh }));
            }} style={({ pressed }) => [styles.restart, { backgroundColor: pressed ? palette.surfaceInteractive : palette.surface, borderColor: palette.borderSubtle }]}>
              <Text style={[styles.restartText, { color: palette.ink }]}>{t('Yeni oyun', 'New game')}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 12, paddingVertical: 18, justifyContent: 'center', alignItems: 'center' },
  panel: { width: '100%', maxWidth: 376, padding: 14, gap: 10, borderWidth: 1, borderRadius: RADIUS.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  heading: { gap: 2 },
  kicker: { fontSize: 11, letterSpacing: 1 },
  title: { fontSize: 35, lineHeight: 40, fontWeight: '700' },
  close: { width: 44, height: 44, borderWidth: 1, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  closeText: { fontSize: 24, lineHeight: 28 },
  scoreRow: { flexDirection: 'row', gap: 8 },
  score: { flex: 1, borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 10, paddingVertical: 5 },
  scoreLabel: { fontSize: 11, lineHeight: 15 },
  scoreValue: { fontSize: 17, lineHeight: 21 },
  board: { alignSelf: 'center', borderWidth: 1, borderRadius: RADIUS.md, padding: 6, gap: 5 },
  boardRow: { flexDirection: 'row', flex: 1, gap: 5 },
  tile: { flex: 1, borderWidth: 1, borderRadius: RADIUS.sm, justifyContent: 'center', alignItems: 'center' },
  number: { fontWeight: '700' },
  tip: { fontSize: 13, lineHeight: 17, textAlign: 'center' },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  control: { minWidth: 44, minHeight: 44, borderWidth: 1, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  controlText: { fontSize: 19, lineHeight: 23 },
  restart: { minHeight: 44, borderWidth: 1, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  restartText: { fontSize: 13, fontWeight: '600' },
});
