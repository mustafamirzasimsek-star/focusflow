import { isUltraTheme, ULTRA_THEME_MODES, type ThemeMode } from '@/types/todo';
import { UltraJewel } from '@/theme/ultraMaterial';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { getThemeDisplay } from '@/i18n/core';
import { useI18n } from '@/i18n/useI18n';
import { useMotionPreference } from '@/theme/motion';
import { FONTS, PALETTES } from '@/theme/tokens';

type Props = { modes: readonly ThemeMode[]; mode: ThemeMode; glass: boolean; onMode: (mode: ThemeMode) => void; onGlass: (glass: boolean) => void };

export function ThemeStudio({ modes, mode, glass, onMode, onGlass }: Props) {
  const { lang, t } = useI18n();
  const { reducedMotion } = useMotionPreference();
  const p = PALETTES[mode];
  const ultra = isUltraTheme(mode);
  const index = Math.max(0, modes.indexOf(mode));
  const [direction, setDirection] = useState(1);
  const x = useSharedValue(0);
  const opacity = useSharedValue(1);
  const stage = useRef<React.ComponentRef<typeof View>>(null);
  const preview = useRef<React.ComponentRef<typeof View>>(null);
  const step = useCallback((delta: number) => {
    if (modes.length < 2) return;
    setDirection(delta);
    onMode(modes[(index + delta + modes.length) % modes.length]);
  }, [index, modes, onMode]);
  const ultraOptions = ULTRA_THEME_MODES.filter(candidate => modes.includes(candidate));
  const chooseUltra = (candidate: ThemeMode) => {
    if (candidate === mode) return;
    setDirection(modes.indexOf(candidate) > index ? 1 : -1);
    onMode(candidate);
  };
  const lastMode = useRef(mode);
  useEffect(() => {
    const changed = lastMode.current !== mode;
    lastMode.current = mode;
    cancelAnimation(x);
    cancelAnimation(opacity);
    if (reducedMotion) { x.set(0); opacity.set(1); return; }
    x.set(changed ? 13 * direction : 0);
    opacity.set(changed ? .66 : .88);
    x.set(withTiming(0, { duration: 190, easing: Easing.out(Easing.cubic) }));
    opacity.set(withTiming(1, { duration: 160 }));
    return () => { cancelAnimation(x); cancelAnimation(opacity); };
  }, [direction, glass, mode, opacity, reducedMotion, x]);
  const motion = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ translateX: x.get() }] }));
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.45,
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > 36 && Math.abs(g.dx) > Math.abs(g.dy)) step(g.dx < 0 ? 1 : -1);
    },
  }), [step]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = preview.current as unknown as HTMLElement | null;
    if (!node) return;
    let origin: { id: number; x: number; y: number } | undefined;
    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      origin = { id: event.pointerId, x: event.clientX, y: event.clientY };
      node.setPointerCapture?.(event.pointerId);
    };
    const clear = () => { origin = undefined; };
    const up = (event: PointerEvent) => {
      if (!origin || origin.id !== event.pointerId) return;
      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      clear();
      if (Math.abs(dx) > 36 && Math.abs(dx) > 1.45 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
    };
    node.addEventListener('pointerdown', down);
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', clear);
    node.addEventListener('lostpointercapture', clear);
    return () => {
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('pointercancel', clear);
      node.removeEventListener('lostpointercapture', clear);
    };
  }, [step]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = stage.current as unknown as HTMLElement | null;
    if (!node) return;
    const handle = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if ((e.target as HTMLElement | null)?.closest('[data-testid=buti-finish-controls],[data-testid=buti-ultra-controls]')) return;
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    };
    node.addEventListener('keydown', handle);
    return () => node.removeEventListener('keydown', handle);
  }, [step]);
  const title = getThemeDisplay(mode, lang).label;
  const sheen = p.isDark ? '#FFFFFF4D' : '#FFFFFFEF';
  const material = (glass || ultra)
    ? { backgroundColor: p.isDark ? '#FFFFFF1A' : '#FFFFFF88', borderColor: sheen, ...(Platform.OS === 'web' ? { backdropFilter: 'blur(5px) saturate(145%)' } : {}) }
    : { backgroundColor: p.surface, borderColor: p.borderSubtle };
  const ultraSheen = ultra && Platform.OS === 'web' ? {
    backgroundImage: p.isDark
      ? 'linear-gradient(148deg,#ffffff3d,transparent 54%,#b8a1ff36)'
      : 'linear-gradient(148deg,#fffffff0,transparent 54%,#b4cef671)',
  } : {};
  const arrow = (delta: -1 | 1) => <Pressable
    accessibilityRole="button"
    accessibilityLabel={delta < 0 ? t('Önceki tema', 'Previous theme') : t('Sonraki tema', 'Next theme')}
    onPress={() => step(delta)}
    disabled={modes.length < 2}
    style={({ pressed }) => [styles.nav, { borderColor: p.borderSubtle, backgroundColor: pressed ? p.primarySoft : p.surface }]}
  >
    <Text style={[styles.chevron, { color: p.ink }]}>{delta < 0 ? '‹' : '›'}</Text>
  </Pressable>;
  return <View ref={stage} testID="buti-theme-studio" style={styles.studio}>
    <View
      ref={preview}
      testID="buti-theme-preview"
      {...(Platform.OS === 'web' ? {} : pan.panHandlers)}
      style={[styles.mask, { backgroundColor: p.bg, borderColor: p.borderSubtle }, Platform.OS === 'web' && ({ touchAction: 'pan-y pinch-zoom' } as object)]}
    >
      <Animated.View style={[styles.specimen, motion]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
        {(glass || ultra) && <>
          <View style={[styles.orb, { backgroundColor: p.primary, opacity: p.isDark ? .28 : .18 }]} />
          <View style={[styles.orb2, { backgroundColor: p.primarySoft }]} />
        </>}
        <View style={styles.instanceTop}>
          <Text style={[styles.wordmark, { color: p.ink }]}>BUTINO</Text>
          {ultra ? <UltraJewel light={!p.isDark} size={24} /> : <Text style={[styles.stamp, { color: p.inkMuted }]}>{t('ÖNİZLEME', 'PREVIEW')}</Text>}
        </View>
        <View style={[styles.task, material, ultraSheen]}>
          {(glass || ultra) && <View style={[styles.light, { backgroundColor: sheen }]} />}
          <View style={[styles.check, { borderColor: p.primary }]}><View style={{ width: 5, height: 5, borderRadius: 2, backgroundColor: p.primary }} /></View>
          <Text style={[styles.taskTitle, { color: p.ink }]} numberOfLines={1}>{t('Kendine bir odak anı ayır', 'Make a little time to focus')}</Text>
          <Text style={[styles.time, { color: p.inkMuted }]}>25:00</Text>
        </View>
        <View style={[styles.dock, material, ultraSheen]}>
          {[t('Liste', 'List'), t('Odak', 'Focus'), t('Tarihler', 'Dates'), t('Profil', 'Profile')].map((label, i) =>
            <View key={label} style={[styles.tab, i === 1 && { backgroundColor: p.primarySoft }]}><Text numberOfLines={1} style={[styles.tabText, { color: p.ink }]}>{label}</Text></View>)}
        </View>
      </Animated.View>
    </View>
    <View style={styles.controls}>
      {arrow(-1)}
      <View style={styles.title} accessibilityLiveRegion="polite" aria-live="polite">
        <Text style={[styles.themeName, { color: p.ink }]}>{title}</Text>
        <Text style={[styles.counter, { color: p.inkMuted }]}>{index + 1} / {modes.length}</Text>
      </View>
      {arrow(1)}
    </View>
    {!ultra && <View testID="buti-finish-controls" accessibilityRole="group" accessibilityLabel={t('Yüzey görünümü', 'Surface finish')}
      style={[styles.finishes, { backgroundColor: p.surfaceSecondary, borderColor: p.borderSubtle }]}>
      {[false, true].map(value => <Pressable key={String(value)} accessibilityRole="button" aria-pressed={glass === value}
        accessibilityState={{ selected: glass === value }}
        accessibilityLabel={value ? t('Cam', 'Glass') : t('Mat', 'Matte')}
        onPress={() => onGlass(value)}
        style={({ pressed }) => [styles.choice, {
          borderColor: glass === value ? p.primary : 'transparent',
          backgroundColor: glass === value ? p.surfaceElevated : pressed ? p.primarySoft : 'transparent',
        }]}>
        <Text style={[styles.choiceLabel, { color: p.ink }]}>{glass === value ? '✓  ' : ''}{value ? t('Cam', 'Glass') : t('Mat', 'Matte')}</Text>
      </Pressable>)}
    </View>}
    {ultraOptions.length > 0 && <View testID="buti-ultra-controls" accessibilityRole="group" accessibilityLabel="Ultra Liquid Glass"
      style={[styles.ultraRow, { backgroundColor: p.surfaceSecondary, borderColor: p.borderSubtle }]}>
      <View style={styles.ultraLabel}>
        <UltraJewel size={19} light={!p.isDark} />
        <Text style={[styles.ultraTitle, {color: p.ink}]}>Ultra Liquid Glass</Text>
      </View>
      <View style={styles.ultraChoices}>
        {ultraOptions.map(option => {
          const day = option === 'ultra-liquid-light';
          const active = mode === option;
          const label = day ? t('Açık', 'Light') : t('Koyu', 'Dark');
          return <Pressable key={option} testID={`buti-preview-${option}`} accessibilityRole="button"
            aria-pressed={active} accessibilityState={{selected:active}} accessibilityLabel={`Ultra Liquid Glass · ${label}`}
            onPress={() => chooseUltra(option)}
            style={({ pressed }) => [styles.choice, styles.ultraChoice, {
              borderColor: active ? p.primary : p.borderSubtle,
              backgroundColor: active ? p.primarySoft : pressed ? p.surfacePressed : p.surfaceElevated,
            }]}>
            <View aria-hidden style={[styles.ultraSwatch, { backgroundColor: day ? '#E3EDFF' : '#192C4B', borderColor: day ? '#9CB2D4' : '#6886B3' }]} />
            <Text style={[styles.choiceLabel, { color: p.ink }]}>{active ? '✓ ' : ''}{label}</Text>
          </Pressable>;
        })}
      </View>
    </View>}
    <Text style={[styles.materialHint, { color: p.inkMuted }]}>
      {ultra ? (p.isDark
        ? t('Obsidyen üzerinde prizmatik kristal.', 'Prismatic crystal over obsidian.')
        : t('İnci beyazı, buz mavisi ve yumuşak cam yansımaları.', 'Pearl white, ice blue and soft glass reflections.')) : glass ? t('Işığı yakalayan, saydam kenarlar.', 'Translucent edges that catch the light.')
        : t('Düz, net yüzeyler.', 'Clean, solid surfaces.')}
    </Text>
  </View>;
}
const styles = StyleSheet.create({
  studio: { gap: 7 },
  mask: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  specimen: { position: 'relative', minHeight: 122, paddingHorizontal: 11, paddingVertical: 9, gap: 7, overflow: 'hidden' },
  orb: { position: 'absolute', width: 94, height: 94, borderRadius: 47, right: -19, top: -28, transform: [{ scaleX: 1.5 }] },
  orb2: { position: 'absolute', width: 85, height: 85, borderRadius: 43, bottom: -46, left: -7, transform: [{ scaleX: 1.45 }] },
  instanceTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  wordmark: { fontSize: 15, fontFamily: FONTS.displayBold, letterSpacing: 1.2 },
  stamp: { fontSize: 9, fontFamily: FONTS.monoSemiBold, letterSpacing: .8 },
  task: { position: 'relative', flexDirection: 'row', alignItems: 'center', minHeight: 38, justifyContent: 'space-between', gap: 7, paddingHorizontal: 8, borderWidth: 1, borderRadius: 9, overflow: 'hidden' },
  light: { position: 'absolute', top: 0, right: 0, left: 0, height: 1 },
  check: { width: 14, height: 14, borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  taskTitle: { flex: 1, fontSize: 11, fontFamily: FONTS.uiSemiBold },
  time: { fontSize: 10, fontFamily: FONTS.monoSemiBold },
  dock: { flexDirection: 'row', gap: 3, borderWidth: 1, borderRadius: 10, alignSelf: 'center', padding: 2, width: '96%' },
  tab: { flex: 1, minWidth: 0, borderRadius: 7, paddingHorizontal: 2, alignItems: 'center', paddingVertical: 4 },
  tabText: { fontSize: 9, fontFamily: FONTS.uiSemiBold },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nav: { width: 44, height: 44, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chevron: { fontFamily: FONTS.uiSemiBold, fontSize: 25, lineHeight: 29 },
  title: { flex: 1, gap: 2, alignItems: 'center' },
  themeName: { textAlign: 'center', fontSize: 14, fontFamily: FONTS.uiBold },
  counter: { fontSize: 10, fontFamily: FONTS.monoSemiBold },
  finishes: { flexDirection: 'row', borderRadius: 13, borderWidth: 1, padding: 3, gap: 4 },
  choice: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  choiceLabel: { fontFamily: FONTS.uiSemiBold, fontSize: 13 },
  ultraRow: { borderRadius: 13, borderWidth: 1, padding: 5, gap: 4 },
  ultraLabel: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, gap: 5 },
  ultraTitle: { fontFamily: FONTS.uiSemiBold, fontSize: 12, flexShrink: 1 },
  ultraChoices: { flexDirection: 'row', gap: 4 },
  ultraChoice: { flexDirection: 'row', gap: 5 },
  ultraSwatch: { width: 11, height: 11, borderRadius: 6, borderWidth: 1 },
  materialHint: { fontFamily: FONTS.ui, fontSize: 12, textAlign: 'center', marginBottom: 6 },
});
