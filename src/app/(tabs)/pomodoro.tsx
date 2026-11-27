import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CheckPixelIcon,
  ChronoHourglassIcon,
  CursorTriangleIcon,
  MemoryCardIcon,
  PausePixelIcon,
  PlayPixelIcon,
  ResetPixelIcon,
  SettingsPixelIcon,
  SkipPixelIcon,
  ThemeConsoleIcon,
} from '@/components/icons/RetroIcons';
import { TaskPickerModal } from '@/components/pomodoro/TaskPickerModal';
import { BevelBox, BevelButton } from '@/components/ui/BevelBox';
import { useAppData } from '@/context/AppDataContext';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
import {
  CATEGORY_MAP,
  POMODORO_PHASE_LIST,
  POMODORO_PRESETS,
  type PomodoroPhase,
} from '@/types/todo';
import {
  computePhaseProgressBlocks,
  formatCountdown,
  POMODORO_CYCLE_LENGTH,
} from '@/utils/pomodoroHelpers';

export default function PomodoroScreen() {
  const { palette, toggleThemeMode } = useAppTheme();
  const {
    todos,
    openSettings,
    preset,
    phase,
    isRunning,
    remainingSeconds,
    totalPhaseSeconds,
    cycleCount,
    focusedTodo,
    dailyStats,
    startOrPause,
    resetTimer,
    skipPhase,
    selectPhase,
    selectPreset,
    setFocusedTodoId,
    toggleTodo,
  } = useAppData();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [tabsWidth, setTabsWidth] = useState(0);
  const phaseIndicator = useSharedValue(0);

  useEffect(() => {
    const idx = POMODORO_PHASE_LIST.findIndex((p) => p.id === phase);
    phaseIndicator.value = withSpring(Math.max(0, idx), {
      damping: 18,
      stiffness: 260,
    });
  }, [phase, phaseIndicator]);

  const tabWidth = tabsWidth > 0 ? tabsWidth / POMODORO_PHASE_LIST.length : 0;

  const indicatorStyle = useAnimatedStyle(() => ({
    width: tabWidth,
    transform: [{ translateX: phaseIndicator.value * tabWidth }],
  }));

  const currentPhaseMeta =
    POMODORO_PHASE_LIST.find((p) => p.id === phase) ?? POMODORO_PHASE_LIST[0];

  const phaseAccent =
    phase === 'odak'
      ? palette.primary
      : phase === 'kisa_mola'
      ? palette.success
      : palette.violet;

  const progressBlocks = computePhaseProgressBlocks(remainingSeconds, totalPhaseSeconds, 15);
  const formattedTime = formatCountdown(remainingSeconds);
  const statusLabel = isRunning ? currentPhaseMeta.statusRunning : currentPhaseMeta.statusIdle;

  const focusedCategory = focusedTodo ? CATEGORY_MAP[focusedTodo.category] : null;
  const focusedAccent = focusedCategory ? palette[focusedCategory.colorKey] : palette.primary;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.bg }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Üst Eski PC / PS1 Konsol Başlığı */}
        <BevelBox style={styles.headerCard} innerStyle={styles.headerInner}>
          <View style={styles.headerTopRow}>
            <View style={styles.brandRow}>
              <View
                style={[
                  styles.iconFrame,
                  { backgroundColor: palette.surfaceAlt, borderColor: palette.bevelDark },
                ]}
              >
                <ChronoHourglassIcon
                  size={26}
                  primaryColor={phaseAccent}
                  accentColor={palette.warning}
                  running={isRunning}
                />
              </View>
              <View>
                <Text style={[styles.title, { color: palette.ink, fontFamily: FONTS.displayBold }]}>
                  ODAK SAYACI
                </Text>
                <Text
                  style={[styles.subtitle, { color: palette.inkMuted, fontFamily: FONTS.monoMedium }]}
                >
                  ODAK.EXE // {palette.isDark ? 'BIOS' : 'KASA'}
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <BevelButton
                accessibilityLabel="Temayı değiştir"
                onPress={toggleThemeMode}
                contentStyle={styles.iconBtn}
              >
                <ThemeConsoleIcon size={18} color={palette.ink} />
              </BevelButton>
              <BevelButton
                accessibilityLabel="Sistem ayarları"
                onPress={openSettings}
                contentStyle={styles.iconBtn}
              >
                <SettingsPixelIcon size={18} color={palette.ink} />
              </BevelButton>
            </View>
          </View>

          {/* Faz sekmeleri (ODAK / KISA MOLA / UZUN MOLA) */}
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

              {POMODORO_PHASE_LIST.map((item) => {
                const selected = phase === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => selectPhase(item.id as PomodoroPhase)}
                    style={styles.tabItem}
                  >
                    <Text
                      style={[
                        styles.tabLabel,
                        {
                          color: selected ? palette.ink : palette.inkMuted,
                          fontFamily: selected ? FONTS.displayBold : FONTS.display,
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </BevelBox>
        </BevelBox>

        {/* Ana Eski PC Penceresi + LCD Sayaç */}
        <BevelBox style={styles.timerWindow} innerStyle={styles.timerWindowInner}>
          {/* Win95 / Retro PC Pencere Çubuğu */}
          <View
            style={[
              styles.windowBar,
              {
                backgroundColor: isRunning ? phaseAccent : palette.surfaceAlt,
                borderBottomColor: palette.bevelOutline,
              },
            ]}
          >
            <View style={styles.windowBarLeft}>
              <CursorTriangleIcon
                size={9}
                color={isRunning ? palette.primaryText : phaseAccent}
              />
              <Text
                style={[
                  styles.windowBarTitle,
                  {
                    color: isRunning ? palette.primaryText : palette.ink,
                    fontFamily: FONTS.displayBold,
                  },
                ]}
              >
                {statusLabel}
              </Text>
            </View>

            {/* Süre önayarları */}
            <View style={styles.presetRow}>
              {POMODORO_PRESETS.map((p) => {
                const isSelected = preset.id === p.id;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => selectPreset(p)}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: isSelected ? palette.surface : 'transparent',
                        borderColor: isSelected
                          ? isRunning
                            ? palette.primaryText
                            : phaseAccent
                          : isRunning
                          ? palette.primaryText
                          : palette.bevelDark,
                        opacity: isSelected ? 1 : 0.78,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        {
                          color: isSelected
                            ? palette.ink
                            : isRunning
                            ? palette.primaryText
                            : palette.inkMuted,
                          fontFamily: FONTS.monoSemiBold,
                        },
                      ]}
                    >
                      {p.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.timerBody}>
            {/* Çökük LCD Sayaç Ekranı */}
            <BevelBox
              variant="inset"
              backgroundColor={palette.surfaceAlt}
              innerStyle={styles.lcdScreen}
            >
              <Text
                style={[
                  styles.clockDigits,
                  {
                    color: isRunning ? phaseAccent : palette.ink,
                    fontFamily: FONTS.displayBold,
                  },
                ]}
              >
                {formattedTime}
              </Text>

              {/* 15 Bloklu PS1 İlerleme Göstergesi */}
              <View style={styles.progressSection}>
                <View style={styles.blocksRow}>
                  {Array.from({ length: 15 }).map((_, index) => {
                    const filled = index < progressBlocks;
                    return (
                      <View
                        key={index}
                        style={[
                          styles.blockCell,
                          {
                            backgroundColor: filled ? phaseAccent : 'transparent',
                            borderColor: filled
                              ? palette.bevelOutline
                              : palette.isDark
                              ? palette.bevelLight
                              : palette.bevelDark,
                            opacity: filled ? 1 : 0.48,
                          },
                        ]}
                      />
                    );
                  })}
                </View>

                <View style={styles.cycleRow}>
                  <Text
                    style={[styles.cycleLabel, { color: palette.inkMuted, fontFamily: FONTS.mono }]}
                  >
                    DÖNGÜ: {cycleCount}/{POMODORO_CYCLE_LENGTH}
                  </Text>
                  <View style={styles.cycleGems}>
                    {Array.from({ length: POMODORO_CYCLE_LENGTH }).map((_, idx) => {
                      const activeGem = idx < cycleCount;
                      return (
                        <View
                          key={idx}
                          style={[
                            styles.gem,
                            {
                              backgroundColor: activeGem ? palette.success : 'transparent',
                              borderColor: activeGem
                                ? palette.success
                                : palette.isDark
                                ? palette.bevelLight
                                : palette.bevelDark,
                              opacity: activeGem ? 1 : 0.55,
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                </View>
              </View>
            </BevelBox>

            {/* Ana Kontroller */}
            <View style={styles.controlsRow}>
              <BevelButton
                accessibilityLabel="Sayacı sıfırla"
                onPress={resetTimer}
                contentStyle={styles.secondaryBtn}
              >
                <ResetPixelIcon size={16} color={palette.ink} />
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: palette.ink, fontFamily: FONTS.display },
                  ]}
                >
                  SIFIRLA
                </Text>
              </BevelButton>

              <BevelButton
                accessibilityLabel={isRunning ? 'Sayacı duraklat' : 'Sayacı başlat'}
                onPress={startOrPause}
                backgroundColor={phaseAccent}
                pressedBackgroundColor={phaseAccent}
                style={styles.primaryBtnWrap}
                contentStyle={styles.primaryBtn}
              >
                {isRunning ? (
                  <PausePixelIcon size={16} color={palette.primaryText} />
                ) : (
                  <PlayPixelIcon size={16} color={palette.primaryText} />
                )}
                <Text
                  style={[
                    styles.primaryBtnText,
                    { color: palette.primaryText, fontFamily: FONTS.displayBold },
                  ]}
                >
                  {isRunning ? 'DURAKLAT' : 'BAŞLAT'}
                </Text>
              </BevelButton>

              <BevelButton
                accessibilityLabel="Sonraki aşamaya geç"
                onPress={skipPhase}
                contentStyle={styles.secondaryBtn}
              >
                <SkipPixelIcon size={16} color={palette.ink} />
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: palette.ink, fontFamily: FONTS.display },
                  ]}
                >
                  ATLA
                </Text>
              </BevelButton>
            </View>
          </View>
        </BevelBox>

        {/* Bağlı Görev Kartı */}
        <BevelBox style={styles.focusCard} innerStyle={styles.focusCardInner}>
          <View style={styles.focusHeaderRow}>
            <View style={styles.focusHeaderLeft}>
              <MemoryCardIcon size={15} color={palette.inkMuted} />
              <Text
                style={[styles.focusHeaderLabel, { color: palette.inkMuted, fontFamily: FONTS.display }]}
              >
                ODAKLANILAN GÖREV
              </Text>
            </View>

            <Pressable
              onPress={() => setPickerOpen(true)}
              style={[
                styles.changeTaskBtn,
                { backgroundColor: palette.primarySoft, borderColor: palette.primary },
              ]}
            >
              <Text
                style={[
                  styles.changeTaskText,
                  { color: palette.primary, fontFamily: FONTS.displayBold },
                ]}
              >
                {focusedTodo ? 'DEĞİŞTİR' : 'GÖREV SEÇ'}
              </Text>
            </Pressable>
          </View>

          {focusedTodo ? (
            <View style={styles.linkedTaskBox}>
              <View style={styles.linkedTaskInfo}>
                <Text
                  style={[
                    styles.linkedTaskTitle,
                    {
                      color: palette.ink,
                      fontFamily: FONTS.monoSemiBold,
                      textDecorationLine: focusedTodo.completed ? 'line-through' : 'none',
                    },
                  ]}
                >
                  {focusedTodo.title}
                </Text>
                <View style={styles.linkedMetaRow}>
                  {focusedCategory ? (
                    <Text
                      style={[
                        styles.linkedMetaText,
                        { color: focusedAccent, fontFamily: FONTS.display },
                      ]}
                    >
                      {focusedCategory.slotCode} · {focusedCategory.label.toLocaleUpperCase('tr-TR')}
                    </Text>
                  ) : null}
                  {focusedTodo.pomodoroCount ? (
                    <Text
                      style={[
                        styles.linkedMetaText,
                        { color: palette.warning, fontFamily: FONTS.displayBold },
                      ]}
                    >
                      · {focusedTodo.pomodoroCount}× ODAK
                    </Text>
                  ) : null}
                </View>
              </View>

              <Pressable
                accessibilityLabel="Odaklanılan görevi tamamla"
                onPress={() => toggleTodo(focusedTodo.id)}
                style={[
                  styles.quickDoneBtn,
                  {
                    backgroundColor: focusedTodo.completed
                      ? palette.success
                      : palette.surfaceAlt,
                    borderColor: focusedTodo.completed ? palette.success : palette.bevelOutline,
                  },
                ]}
              >
                <CheckPixelIcon
                  size={15}
                  color={focusedTodo.completed ? palette.primaryText : palette.inkMuted}
                />
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => setPickerOpen(true)} style={styles.emptyFocusBox}>
              <Text
                style={[styles.emptyFocusText, { color: palette.inkMuted, fontFamily: FONTS.mono }]}
              >
                İsteğe bağlı: Görev listesinden bir hedef bağlayarak tamamladığın odak oturumlarını takip edebilirsin.
              </Text>
            </Pressable>
          )}
        </BevelBox>

        {/* Eski PC Alt Durum Çubuğu */}
        <BevelBox variant="inset" backgroundColor={palette.surfaceAlt} innerStyle={styles.statusStrip}>
          <Text style={[styles.statusStripText, { color: palette.inkMuted, fontFamily: FONTS.monoMedium }]}>
            BUGÜN: {dailyStats.completedSessions} OTURUM
          </Text>
          <Text style={[styles.statusStripText, { color: palette.ink, fontFamily: FONTS.monoSemiBold }]}>
            TOPLAM: {dailyStats.totalFocusMinutes} DK
          </Text>
        </BevelBox>
      </ScrollView>

      <TaskPickerModal
        visible={pickerOpen}
        todos={todos}
        selectedId={focusedTodo?.id ?? null}
        onSelect={setFocusedTodoId}
        onClose={() => setPickerOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: 28,
    gap: SPACING.md,
  },
  headerCard: {},
  headerInner: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  iconFrame: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  title: {
    fontSize: 22,
    letterSpacing: 0.8,
    lineHeight: 24,
  },
  subtitle: {
    fontSize: 11,
    letterSpacing: 0.4,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 12,
    letterSpacing: 0.4,
  },
  timerWindow: {},
  timerWindowInner: {
    overflow: 'hidden',
  },
  windowBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1.5,
    gap: 8,
  },
  windowBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  windowBarTitle: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  presetChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 10,
  },
  timerBody: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  lcdScreen: {
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 14,
    gap: 14,
  },
  clockDigits: {
    fontSize: 56,
    lineHeight: 60,
    letterSpacing: 3,
    fontVariant: ['tabular-nums'],
  },
  progressSection: {
    width: '100%',
    gap: 8,
  },
  blocksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    width: '100%',
  },
  blockCell: {
    flex: 1,
    height: 10,
    borderWidth: 1,
  },
  cycleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cycleLabel: {
    fontSize: 11,
  },
  cycleGems: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  gem: {
    width: 10,
    height: 10,
    borderWidth: 1.5,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  primaryBtnWrap: {
    flex: 1.5,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  primaryBtnText: {
    fontSize: 15,
    letterSpacing: 0.7,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  secondaryBtnText: {
    fontSize: 12,
    letterSpacing: 0.4,
  },
  focusCard: {},
  focusCardInner: {
    padding: SPACING.md,
    gap: 10,
  },
  focusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  focusHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  focusHeaderLabel: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
  changeTaskBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1.5,
  },
  changeTaskText: {
    fontSize: 11,
    letterSpacing: 0.4,
  },
  linkedTaskBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  linkedTaskInfo: {
    flex: 1,
    gap: 4,
  },
  linkedTaskTitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  linkedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  linkedMetaText: {
    fontSize: 11,
    letterSpacing: 0.4,
  },
  quickDoneBtn: {
    width: 34,
    height: 34,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFocusBox: {
    paddingVertical: 4,
  },
  emptyFocusText: {
    fontSize: 12,
    lineHeight: 18,
  },
  statusStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  statusStripText: {
    fontSize: 11,
    letterSpacing: 0.3,
  },
});
