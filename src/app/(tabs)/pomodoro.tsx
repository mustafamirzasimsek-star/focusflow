import { Game2048Modal } from '@/components/games/Game2048Modal';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  FadeIn,
  FadeOut,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CheckPixelIcon,
  ChronoHourglassIcon,
  ClosePixelIcon,
  PausePixelIcon,
  PlayPixelIcon,
  Ps2CycleTowers,
  Ps2SegmentDial,
  ResetPixelIcon,
  SettingsPixelIcon,
  SkipPixelIcon,
  ThemeConsoleIcon,
  TileMergeIcon,
} from '@/components/icons/RetroIcons';
import { FocusCompleteModal } from '@/components/pomodoro/FocusCompleteModal';
import { StopwatchPanel } from '@/components/pomodoro/StopwatchPanel';
import { TaskPickerModal } from '@/components/pomodoro/TaskPickerModal';
import { ProBadge } from '@/components/pro/ProBadge';
import { QuickCaptureSheet } from '@/components/todo/QuickCaptureSheet';
import { MotionReveal } from '@/components/ui/MotionReveal';
import { BevelButton } from '@/components/ui/BevelBox';
import { useAppData } from '@/context/AppDataContext';
import { useSubscription } from '@/context/SubscriptionContext';
import { useI18n } from '@/i18n/useI18n';
import { MOTION_DURATIONS, MOTION_SPRINGS, useMotionPreference } from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import {
  FONTS,
  NUMERIC_TEXT_STYLE,
  PALETTES,
  RADIUS,
  SPACING,
  THEME_SHADOWS,
} from '@/theme/tokens';
import {
  CATEGORY_MAP,
  POMODORO_PRESETS,
  type PomodoroPhase,
  type PomodoroPreset,
} from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';
import {
  clampCustomMinutes,
  formatCountdown,
  MAX_CUSTOM_MINUTES,
  MIN_CUSTOM_MINUTES,
  POMODORO_CYCLE_LENGTH,
} from '@/utils/pomodoroHelpers';
import { playSoundEffect } from '@/utils/soundEffects';

const PHASE_TABS: {
  id: PomodoroPhase;
  labelTr: string;
  labelEn: string;
  idleTr: string;
  idleEn: string;
  activeTr: string;
  activeEn: string;
}[] = [
  {
    id: 'odak',
    labelTr: 'Odak',
    labelEn: 'Focus',
    idleTr: 'Hazır',
    idleEn: 'Ready',
    activeTr: 'Odakta',
    activeEn: 'Focusing',
  },
  {
    id: 'kisa_mola',
    labelTr: 'Kısa',
    labelEn: 'Short',
    idleTr: 'Kısa Mola',
    idleEn: 'Short Break',
    activeTr: 'Molada',
    activeEn: 'On Break',
  },
  {
    id: 'uzun_mola',
    labelTr: 'Uzun',
    labelEn: 'Long',
    idleTr: 'Uzun Mola',
    idleEn: 'Long Break',
    activeTr: 'Dinlenme',
    activeEn: 'Resting',
  },
];

const DIAL_SIZE = 224;
const LIGHT_BG = PALETTES.klasik.bg;

type FocusInstrumentMode = 'pomodoro' | 'stopwatch';

function getPresetMinutesForPhase(preset: PomodoroPreset, phase: PomodoroPhase): number {
  if (phase === 'odak') return preset.focusMinutes;
  if (phase === 'kisa_mola') return preset.shortBreakMinutes;
  return preset.longBreakMinutes;
}

export default function PomodoroScreen() {
  const { palette, settings, themeProgress, toggleThemeMode } = useAppTheme();
  const { t } = useI18n();
  const { reducedMotion } = useMotionPreference();
  const { isPro } = useSubscription();
  const {
    todos,
    addTodo,
    openSettings,
    preset,
    phase,
    customDurationMinutes,
    isRunning,
    remainingSeconds,
    totalPhaseSeconds,
    cycleCount,
    focusedTodo,
    dailyStats,
    completedSessionPrompt,
    dismissCompletedSessionPrompt,
    startBreakFromPrompt,
    startOrPause,
    resetTimer,
    skipPhase,
    selectPhase,
    selectPreset,
    setCustomPhaseDuration,
    logManualFocusMinutes,
    setFocusedTodoId,
    toggleTodo,
  } = useAppData();

  const [instrumentMode, setInstrumentMode] = useState<FocusInstrumentMode>('pomodoro');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const closeGame = useCallback(() => setGameOpen(false), []);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [customEditorOpen, setCustomEditorOpen] = useState(false);
  const [customInputText, setCustomInputText] = useState('');
  const [customError, setCustomError] = useState(false);
  const customInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const modeIndicator = useSharedValue(0);
  const instrumentArrival = useSharedValue(1);
  const modeRef = useRef<FocusInstrumentMode>('pomodoro');
  function selectInstrument(next: FocusInstrumentMode) {
    if (modeRef.current === next) return;
    modeRef.current = next;
    cancelAnimation(instrumentArrival);
    instrumentArrival.set(reducedMotion ? 1 : 0);
    if (!reducedMotion) instrumentArrival.set(withTiming(1, { duration: 205, easing: Easing.out(Easing.cubic) }));
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setInstrumentMode(next);
  }
  const phaseIndicator = useSharedValue(0);
  const dialBreath = useSharedValue(0);

  const sortedPresets = useMemo(
    () => [...POMODORO_PRESETS].sort((a, b) => a.focusMinutes - b.focusMinutes),
    []
  );

  const activeDarkBg = palette.isDark ? palette.bg : PALETTES.bios.bg;

  const screenBgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(themeProgress.value, [0, 1], [LIGHT_BG, activeDarkBg]),
  }), [activeDarkBg]);

  useEffect(() => {
    const target = instrumentMode === 'stopwatch' ? 1 : 0;
    modeIndicator.value = reducedMotion
      ? withTiming(target, { duration: 0 })
      : withSpring(target, MOTION_SPRINGS.snappy);
  }, [instrumentMode, reducedMotion, modeIndicator]);

  const pomodoroPanelMotion = useAnimatedStyle(() => {
    const progress = reducedMotion ? 1 : instrumentArrival.get();
    return { opacity: 0.42 + progress * 0.58, transform: [{ translateX: (1 - progress) * -12 }, { translateY: (1 - progress) * 4 }] };
  });
  const stopwatchPanelMotion = useAnimatedStyle(() => {
    const progress = reducedMotion ? 1 : instrumentArrival.get();
    return { opacity: 0.42 + progress * 0.58, transform: [{ translateX: (1 - progress) * 12 }, { translateY: (1 - progress) * 4 }] };
  });

  const modeIndicatorStyle = useAnimatedStyle(() => ({
    left: `${modeIndicator.value * 50}%`,
  }));

  useEffect(() => {
    const idx = Math.max(
      0,
      PHASE_TABS.findIndex((p) => p.id === phase)
    );
    phaseIndicator.value = reducedMotion
      ? withTiming(idx, { duration: 0 })
      : withSpring(idx, MOTION_SPRINGS.snappy);
  }, [phase, reducedMotion, phaseIndicator]);

  useEffect(() => {
    cancelAnimation(dialBreath);
    if (reducedMotion) {
      dialBreath.set(isRunning ? 0.55 : 0);
    } else if (isRunning) {
      dialBreath.set(withSequence(
        withTiming(1, { duration: 170, easing: Easing.out(Easing.cubic) }),
        withTiming(0.55, { duration: 280, easing: Easing.out(Easing.cubic) }),
      ));
    } else {
      dialBreath.set(withTiming(0, { duration: MOTION_DURATIONS.fast }));
    }
    return () => cancelAnimation(dialBreath);
  }, [isRunning, reducedMotion, dialBreath]);

  useEffect(() => {
    if (!customEditorOpen) return;
    const focusTimer = setTimeout(() => {
      customInputRef.current?.focus();
    }, 40);
    return () => clearTimeout(focusTimer);
  }, [customEditorOpen]);

  const indicatorStyle = useAnimatedStyle(() => ({
    left: `${phaseIndicator.value * (100 / 3)}%`,
  }));

  const dialPulseStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: reducedMotion
          ? 1
          : interpolate(dialBreath.value, [0, 0.55, 1], [1, 1, 1.012], Extrapolation.CLAMP),
      },
    ],
  }));

  const dialPerimeterStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      dialBreath.value,
      [0, 1],
      [0, palette.isDark ? 0.32 : 0.24],
      Extrapolation.CLAMP
    ),
    transform: [
      {
        scale: reducedMotion
          ? 1
          : interpolate(dialBreath.value, [0, 1], [0.992, 1.016], Extrapolation.CLAMP),
      },
    ],
  }));

  const currentTab = PHASE_TABS.find((p) => p.id === phase) ?? PHASE_TABS[0];

  const phaseAccent =
    phase === 'odak'
      ? palette.brand.primary
      : phase === 'kisa_mola'
      ? palette.success
      : palette.violet;

  const phasePressedAccent =
    phase === 'odak' ? palette.brand.primaryPressed : phaseAccent;

  const phaseSoft =
    phase === 'odak'
      ? palette.brand.primarySoft
      : phase === 'kisa_mola'
      ? palette.successSoft
      : palette.violetSoft;

  const phaseBorder = phase === 'odak' ? palette.brand.primaryBorder : phaseAccent;

  const elapsedRatio =
    totalPhaseSeconds > 0
      ? Math.max(0, Math.min(1, (totalPhaseSeconds - remainingSeconds) / totalPhaseSeconds))
      : 0;

  const dialProgress = isRunning ? Math.max(elapsedRatio, 1 / 24) : elapsedRatio;
  const formattedTime = formatCountdown(remainingSeconds);
  const isLongDuration = formattedTime.length > 5;
  const focusedCategory = focusedTodo ? CATEGORY_MAP[focusedTodo.category] : null;
  const focusedAccent = focusedCategory
    ? focusedCategory.colorKey === 'primary'
      ? palette.brand.primary
      : palette[focusedCategory.colorKey]
    : palette.brand.primary;

  const openCustomEditor = () => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setCustomInputText('');
    setCustomError(false);
    setCustomEditorOpen(true);
  };

  const closeCustomEditor = () => {
    setCustomEditorOpen(false);
    setCustomError(false);
    Keyboard.dismiss();
  };

  const handleToggleCustomEditor = () => {
    if (customEditorOpen) {
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      closeCustomEditor();
    } else {
      openCustomEditor();
    }
  };

  const handleClockPress = () => {
    if (isRunning) return;
    handleToggleCustomEditor();
  };

  const handleApplyCustomDuration = () => {
    const validMinutes = clampCustomMinutes(customInputText);
    if (validMinutes === null) {
      setCustomError(true);
      return;
    }
    setCustomPhaseDuration(validMinutes);
    setCustomError(false);
    setCustomEditorOpen(false);
    Keyboard.dismiss();
  };

  const handlePhaseSelect = (nextPhase: PomodoroPhase) => {
    if (customEditorOpen) {
      setCustomEditorOpen(false);
      setCustomError(false);
    }
    selectPhase(nextPhase);
  };

  const handlePresetSelect = (nextPreset: PomodoroPreset) => {
    if (customEditorOpen) {
      setCustomEditorOpen(false);
      setCustomError(false);
    }
    selectPreset(nextPreset);
  };

  const handleStartOrPause = () => {
    if (customEditorOpen) {
      setCustomEditorOpen(false);
      setCustomError(false);
      Keyboard.dismiss();
    }
    startOrPause();
  };

  const isCustomActive = customDurationMinutes !== null || customEditorOpen;
  const shadows = THEME_SHADOWS[palette.mode];

  return (
    <Animated.View style={[styles.safeArea, screenBgStyle]}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* Minimalist Donanım-Enstrüman Üst Çubuğu (Liste başlığından ayrışan açık düzen) */}
          <View style={styles.instrumentTopBar}>
            <View style={styles.brandRow}>
              <View
                style={[
                  styles.iconFrame,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <ChronoHourglassIcon
                  size={20}
                  primaryColor={phaseAccent}
                  accentColor={palette.inkMuted}
                  running={isRunning}
                />
              </View>
              <View style={styles.titleBlock}>
                <Text style={[styles.title, { color: palette.ink, fontFamily: FONTS.displayBold }]}>
                  BUTINO
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.subtitleTag,
                    { color: palette.inkSubtle, fontFamily: FONTS.monoMedium },
                  ]}
                >
                  {instrumentMode === 'stopwatch'
                    ? t('SERBEST KRONOMETRE', 'FREE STOPWATCH')
                    : t('ODAK ZAMANLAYICI', 'FOCUS TIMER')}
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <BevelButton
                accessibilityRole="button"
                accessibilityLabel={t('2048 mola oyununu aç', 'Open 2048 break game')}
                backgroundColor={palette.surface}
                pressedBackgroundColor={palette.surfaceInteractive}
                onPress={() => setGameOpen(true)}
                contentStyle={styles.iconBtn}
              >
                <TileMergeIcon size={18} color={palette.ink} accentColor={palette.brand.primary}
                  accentInk={palette.brand.onPrimary} />
              </BevelButton>
              <BevelButton
                accessibilityLabel={t('Temayı değiştir', 'Switch theme')}
                backgroundColor={palette.surface}
                pressedBackgroundColor={palette.surfaceInteractive}
                onPress={toggleThemeMode}
                contentStyle={styles.iconBtn}
              >
                <ThemeConsoleIcon size={17} color={palette.ink} />
              </BevelButton>
              <BevelButton
                accessibilityLabel={t('Sistem ayarları', 'Settings')}
                backgroundColor={palette.surface}
                pressedBackgroundColor={palette.surfaceInteractive}
                onPress={openSettings}
                contentStyle={styles.iconBtn}
              >
                <SettingsPixelIcon size={17} color={palette.ink} />
              </BevelButton>
            </View>
          </View>

          {/* Apple Tarzı Üst Enstrüman Seçici: Pomodoro | Kronometre + PRO */}
          <View
            accessibilityRole="tablist"
            style={[
              styles.modeTabsOuter,
              {
                backgroundColor: palette.bgSecondary,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            <View style={styles.modeTabsTrack}>
              <Animated.View
                style={[
                  styles.modeActiveIndicator,
                  shadows.card,
                  modeIndicatorStyle,
                  {
                    backgroundColor: palette.surfaceElevated,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              />
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: instrumentMode === 'pomodoro' }}
                aria-selected={instrumentMode === 'pomodoro'}
                onPress={() => selectInstrument('pomodoro')}
                style={styles.modeTabItem}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: instrumentMode === 'pomodoro' ? palette.ink : palette.inkMuted,
                      fontFamily:
                        instrumentMode === 'pomodoro' ? FONTS.uiBold : FONTS.uiSemiBold,
                      fontWeight: instrumentMode === 'pomodoro' ? '700' : '600',
                    },
                  ]}
                >
                  Pomodoro
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: instrumentMode === 'stopwatch' }}
                aria-selected={instrumentMode === 'stopwatch'}
                onPress={() => selectInstrument('stopwatch')}
                style={styles.modeTabItem}
              >
                <View style={styles.stopwatchTabLabelRow}>
                  <Text
                    style={[
                      styles.tabLabel,
                      {
                        color: instrumentMode === 'stopwatch' ? palette.ink : palette.inkMuted,
                        fontFamily:
                          instrumentMode === 'stopwatch' ? FONTS.uiBold : FONTS.uiSemiBold,
                        fontWeight: instrumentMode === 'stopwatch' ? '700' : '600',
                      },
                    ]}
                  >
                    {t('Kronometre', 'Stopwatch')}
                  </Text>
                  <ProBadge active={isPro} size="xs" />
                </View>
              </Pressable>
            </View>
          </View>

          <Animated.View
            testID="stopwatch-motion-panel"
            style={[
              styles.modePanel,
              instrumentMode === 'stopwatch' ? styles.modePanelVisible : styles.modePanelHidden,
              stopwatchPanelMotion,
            ]}
          >
            <StopwatchPanel
              focusedTodoTitle={focusedTodo?.title ?? null}
              onOpenTaskPicker={() => setPickerOpen(true)}
              onSaveFocusMinutes={logManualFocusMinutes}
            />
          </Animated.View>

          <Animated.View
            testID="pomodoro-motion-panel"
            style={[
              styles.modePanel,
              instrumentMode === 'pomodoro' ? styles.modePanelVisible : styles.modePanelHidden,
              pomodoroPanelMotion,
            ]}
          >
              {/* Faz Seçici (Odak · Kısa · Uzun) */}
          <View
            style={[
              styles.tabsOuter,
              {
                backgroundColor: palette.bgSecondary,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            <View style={styles.tabsTrack}>
              <Animated.View
                style={[
                  styles.activeIndicator,
                  shadows.card,
                  indicatorStyle,
                  {
                    backgroundColor: palette.surfaceElevated,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              />
              {PHASE_TABS.map((item) => {
                const selected = phase === item.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => handlePhaseSelect(item.id)}
                    style={styles.tabItem}
                  >
                    <Text
                      style={[
                        styles.tabLabel,
                        {
                          color: selected ? palette.ink : palette.inkMuted,
                          fontFamily: selected ? FONTS.uiBold : FONTS.uiSemiBold,
                          fontWeight: selected ? '700' : '600',
                        },
                      ]}
                    >
                      {t(item.labelTr, item.labelEn)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Mat Grafit / Fildişi Donanım Kadran Gövdesi */}
          <View
            style={[
              styles.heroChassis,
              shadows.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            {/* Gömülü Mat Kadran Kuyusu (bgSecondary inside surface) */}
            <View
              style={[
                styles.dialWell,
                {
                  backgroundColor: palette.bgSecondary,
                  borderColor: palette.borderSubtle,
                },
              ]}
            >
              <View style={styles.dialContainer}>
                {/* Çalışırken sade, neon parıltısız hassas çevre halkası */}
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.dialPerimeterRing,
                    dialPerimeterStyle,
                    { borderColor: phaseAccent },
                  ]}
                />

                <Animated.View style={[styles.dialRingWrap, dialPulseStyle]}>
                  <Ps2SegmentDial
                    size={DIAL_SIZE}
                    progressRatio={dialProgress}
                    activeColor={phaseAccent}
                    idleColor={palette.inkSubtle}
                    highlightColor={palette.surfaceElevated}
                  />
                </Animated.View>

                <Pressable
                  disabled={isRunning}
                  onPress={handleClockPress}
                  accessibilityRole={isRunning ? 'timer' : 'button'}
                  accessibilityLabel={
                    isRunning
                      ? t(`Kalan süre ${formattedTime}`, `Time remaining ${formattedTime}`)
                      : t(
                          `Süre ${formattedTime}, özel dakika belirlemek için dokunun`,
                          `Duration ${formattedTime}, tap to set custom minutes`
                        )
                  }
                  style={({ pressed }) => [
                    styles.clockOverlay,
                    !isRunning && pressed ? styles.clockOverlayPressed : null,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.clockDigits,
                      NUMERIC_TEXT_STYLE,
                      isLongDuration ? styles.clockDigitsCompact : null,
                      {
                        color: isRunning ? phaseAccent : palette.ink,
                        fontFamily: FONTS.numericBold,
                      },
                    ]}
                  >
                    {formattedTime}
                  </Text>
                  <Text
                    style={[
                      styles.statusTag,
                      { color: palette.inkMuted, fontFamily: FONTS.monoMedium },
                    ]}
                  >
                    {isRunning
                      ? t(currentTab.activeTr, currentTab.activeEn)
                      : t(currentTab.idleTr, currentTab.idleEn)}
                  </Text>
                </Pressable>
              </View>

              {/* Süre önayarları (15 / 25 / 50 dk) + Özel süre çipi */}
              <View style={styles.presetRow}>
                {sortedPresets.map((p) => {
                  const isSelected = customDurationMinutes === null && preset.id === p.id;
                  const chipMinutes = getPresetMinutesForPhase(p, phase);
                  return (
                    <Pressable
                      key={p.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={t(`${chipMinutes} dakika`, `${chipMinutes} minutes`)}
                      onPress={() => handlePresetSelect(p)}
                      style={[
                        styles.presetChip,
                        {
                          backgroundColor: isSelected ? phaseSoft : palette.surface,
                          borderColor: isSelected ? phaseBorder : palette.borderSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          NUMERIC_TEXT_STYLE,
                          {
                            color: isSelected ? phaseAccent : palette.inkMuted,
                            fontFamily: FONTS.numeric,
                          },
                        ]}
                      >
                        {chipMinutes} {t('dk', 'min')}
                      </Text>
                    </Pressable>
                  );
                })}

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isCustomActive }}
                  accessibilityLabel={t('Özel süre gir', 'Enter custom duration')}
                  onPress={handleToggleCustomEditor}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: isCustomActive ? phaseSoft : palette.surface,
                      borderColor: isCustomActive ? phaseBorder : palette.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      NUMERIC_TEXT_STYLE,
                      {
                        color: isCustomActive ? phaseAccent : palette.inkMuted,
                        fontFamily: FONTS.numeric,
                      },
                    ]}
                  >
                    {customDurationMinutes !== null
                      ? t(`Özel · ${customDurationMinutes} dk`, `Custom · ${customDurationMinutes} min`)
                      : t('Özel', 'Custom')}
                  </Text>
                </Pressable>
              </View>

              {/* Satır içi Özel Süre Giriş Alanı */}
              {customEditorOpen ? (
                <Animated.View
                  entering={reducedMotion ? undefined : FadeIn.duration(MOTION_DURATIONS.fast)}
                  exiting={reducedMotion ? undefined : FadeOut.duration(MOTION_DURATIONS.instant)}
                  style={styles.customEditorWrap}
                >
                  <View style={styles.customEditorRow}>
                    <View
                      style={[
                        styles.customInputBox,
                        {
                          backgroundColor: palette.surface,
                          borderColor: customError ? palette.danger : phaseAccent,
                        },
                      ]}
                    >
                      <TextInput
                        ref={customInputRef}
                        value={customInputText}
                        onChangeText={(text) => {
                          setCustomInputText(text.replace(/[^0-9]/g, '').slice(0, 3));
                          if (customError) setCustomError(false);
                        }}
                        placeholder={t('dk (1-180)', 'min (1-180)')}
                        placeholderTextColor={palette.inkSubtle}
                        keyboardType="number-pad"
                        returnKeyType="done"
                        maxLength={3}
                        onSubmitEditing={handleApplyCustomDuration}
                        accessibilityLabel={t('Özel süre dakika girişi', 'Custom duration in minutes')}
                        style={[
                          styles.customInput,
                          NUMERIC_TEXT_STYLE,
                          { color: palette.ink, fontFamily: FONTS.numericBold },
                        ]}
                      />
                    </View>

                    <BevelButton
                      accessibilityLabel={t('Özel süreyi uygula', 'Apply custom duration')}
                      onPress={handleApplyCustomDuration}
                      backgroundColor={phaseAccent}
                      pressedBackgroundColor={phasePressedAccent}
                      style={{ borderColor: phaseBorder }}
                      contentStyle={styles.applyBtnContent}
                    >
                      <Text
                        style={[
                          styles.applyBtnText,
                          { color: palette.brand.onPrimary, fontFamily: FONTS.uiBold },
                        ]}
                      >
                        {t('Uygula', 'Apply')}
                      </Text>
                    </BevelButton>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('Özel süre girişini kapat', 'Close custom duration input')}
                      onPress={closeCustomEditor}
                      hitSlop={6}
                      style={[
                        styles.closeCustomBtn,
                        {
                          backgroundColor: palette.surface,
                          borderColor: palette.borderSubtle,
                        },
                      ]}
                    >
                      <ClosePixelIcon size={12} color={palette.inkMuted} />
                    </Pressable>
                  </View>

                  {customError ? (
                    <Text
                      style={[
                        styles.customErrorText,
                        NUMERIC_TEXT_STYLE,
                        { color: palette.danger, fontFamily: FONTS.numeric },
                      ]}
                    >
                      {t(
                        `${MIN_CUSTOM_MINUTES}–${MAX_CUSTOM_MINUTES} dk arası bir sayı girin`,
                        `Enter a number between ${MIN_CUSTOM_MINUTES}–${MAX_CUSTOM_MINUTES} min`
                      )}
                    </Text>
                  ) : null}
                </Animated.View>
              ) : null}
            </View>

            <View style={[styles.chassisDivider, { backgroundColor: palette.divider }]} />

            {/* 4'lü Mimari Döngü Kuleleri + Bugünkü Süre */}
            <View style={styles.cycleFooter}>
              <View style={styles.towersWrap}>
                <Ps2CycleTowers
                  completed={cycleCount}
                  total={POMODORO_CYCLE_LENGTH}
                  activeColor={palette.success}
                  idleColor={palette.inkSubtle}
                  surfaceColor={palette.bgSecondary}
                  highlightColor={palette.surfaceElevated}
                />
                <Text
                  style={[
                    styles.cycleCountText,
                    NUMERIC_TEXT_STYLE,
                    { color: palette.inkMuted, fontFamily: FONTS.numeric },
                  ]}
                >
                  {cycleCount}/{POMODORO_CYCLE_LENGTH}
                </Text>
              </View>

              <View style={styles.todayWrap}>
                <Text
                  style={[
                    styles.todayLabel,
                    { color: palette.inkMuted, fontFamily: FONTS.monoMedium },
                  ]}
                >
                  {t('Bugün ·', 'Today ·')}
                </Text>
                <Text
                  style={[
                    styles.todayValue,
                    NUMERIC_TEXT_STYLE,
                    { color: palette.ink, fontFamily: FONTS.numeric },
                  ]}
                >
                  {dailyStats.totalFocusMinutes} {t('dk', 'min')}
                </Text>
              </View>
            </View>
          </View>

          {/* Tek Satır Bağlı Görev Yuvası */}
          <View
            style={[
              styles.focusRow,
              {
                backgroundColor: palette.surface,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            {focusedTodo ? (
              <>
                <Pressable onPress={() => setPickerOpen(true)} style={styles.focusTextHit}>
                  <View style={[styles.catDot, { backgroundColor: focusedAccent }]} />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.linkedTitle,
                      {
                        color: palette.ink,
                        fontFamily: FONTS.uiSemiBold,
                        textDecorationLine: focusedTodo.completed ? 'line-through' : 'none',
                      },
                    ]}
                  >
                    {focusedTodo.title}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('Odaklanılan görevi tamamla', 'Complete linked task')}
                  onPress={() => toggleTodo(focusedTodo.id)}
                  hitSlop={6}
                  style={[
                    styles.quickDoneBtn,
                    {
                      backgroundColor: focusedTodo.completed
                        ? palette.success
                        : palette.bgSecondary,
                      borderColor: focusedTodo.completed ? palette.success : palette.borderSubtle,
                    },
                  ]}
                >
                  <CheckPixelIcon
                    size={14}
                    color={focusedTodo.completed ? palette.brand.onPrimary : palette.inkMuted}
                  />
                </Pressable>
              </>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Odaklanılacak görev bağla', 'Link a focus task')}
                onPress={() => setPickerOpen(true)}
                style={styles.emptyFocusHit}
              >
                <Text
                  style={[
                    styles.emptyFocusLabel,
                    { color: palette.inkMuted, fontFamily: FONTS.uiSemiBold },
                  ]}
                >
                  {t('+ Görev bağla', '+ Link task')}
                </Text>
              </Pressable>
            )}
          </View>

          {/* Başparmak Bölgesi Donanım Kontrol Güvertesi */}
          <View style={styles.controlsRow}>
            <BevelButton
              accessibilityLabel={t('Sayacı sıfırla', 'Reset timer')}
              backgroundColor={palette.surface}
              pressedBackgroundColor={palette.surfaceInteractive}
              onPress={resetTimer}
              contentStyle={styles.sideControlBtn}
            >
              <ResetPixelIcon size={18} color={palette.ink} />
            </BevelButton>

            <BevelButton
              accessibilityLabel={
                isRunning ? t('Sayacı duraklat', 'Pause timer') : t('Sayacı başlat', 'Start timer')
              }
              onPress={handleStartOrPause}
              backgroundColor={phaseAccent}
              pressedBackgroundColor={phasePressedAccent}
              style={[
                styles.primaryBtnWrap,
                shadows.elevated,
                { borderColor: phaseBorder },
              ]}
              contentStyle={styles.primaryBtn}
            >
              <MotionReveal key={isRunning ? 'pause' : 'play'} duration={140} travel={3}>
                {isRunning ? <PausePixelIcon size={17} color={palette.brand.onPrimary} />
                  : <PlayPixelIcon size={17} color={palette.brand.onPrimary} />}
              </MotionReveal>
              <Text
                style={[
                  styles.primaryBtnText,
                  { color: palette.brand.onPrimary, fontFamily: FONTS.uiBold },
                ]}
              >
                {isRunning ? t('Duraklat', 'Pause') : t('Başlat', 'Start')}
              </Text>
            </BevelButton>

            <BevelButton
              accessibilityLabel={t('Sonraki aşamaya geç', 'Skip to next phase')}
              backgroundColor={palette.surface}
              pressedBackgroundColor={palette.surfaceInteractive}
              onPress={skipPhase}
              contentStyle={styles.sideControlBtn}
            >
              <SkipPixelIcon size={18} color={palette.ink} />
            </BevelButton>
          </View>
          </Animated.View>

          {/* Dikkat Dağıtmayan Hızlı Fikir Yakalama Çipi */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(
              'Aklına gelen fikri hızlıca görev olarak yakala',
              'Quickly capture a thought as a task'
            )}
            onPress={() => {
              void triggerSelectHaptic(settings.hapticsEnabled);
              void playSoundEffect('click', settings.soundEnabled);
              setQuickCaptureOpen(true);
            }}
            style={({ pressed }) => [
              styles.quickCapturePill,
              {
                backgroundColor: pressed ? palette.surfaceInteractive : palette.surface,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            <Text
              style={[
                styles.quickCaptureText,
                { color: palette.inkMuted, fontFamily: FONTS.uiSemiBold },
              ]}
            >
              {t('+ Aklına gelen fikri yakala', '+ Quick capture an idea')}
            </Text>
          </Pressable>
        </ScrollView>

        <Game2048Modal visible={gameOpen} onClose={closeGame} />

        <TaskPickerModal
          visible={pickerOpen}
          todos={todos}
          selectedId={focusedTodo?.id ?? null}
          onSelect={setFocusedTodoId}
          onClose={() => setPickerOpen(false)}
        />

        <QuickCaptureSheet
          visible={quickCaptureOpen}
          onClose={() => setQuickCaptureOpen(false)}
          onCapture={(title) => {
            addTodo({
              title,
              category: 'genel',
              priority: 'orta',
              schedule: 'today',
            });
          }}
        />

        <FocusCompleteModal
          summary={completedSessionPrompt}
          onDismiss={dismissCompletedSessionPrompt}
          onStartBreak={startBreakFromPrompt}
          onCompleteLinkedTodo={(todoId) => {
            toggleTodo(todoId);
            dismissCompletedSessionPrompt();
          }}
        />
      </SafeAreaView>
    </Animated.View>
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
    paddingBottom: 24,
    gap: 12,
  },
  instrumentTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    gap: SPACING.sm,
  },
  brandRow: {
    flexShrink: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconFrame: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  titleBlock: {
    flexShrink: 1,
    minWidth: 0,
    justifyContent: 'center',
    gap: 1,
  },
  title: {
    fontSize: 19,
    letterSpacing: 1.2,
    lineHeight: 21,
  },
  subtitleTag: {
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 13,
  },
  headerActions: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTabsOuter: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 3,
  },
  modeTabsTrack: {
    flexDirection: 'row',
    position: 'relative',
    height: 36,
    overflow: 'hidden',
  },
  modeActiveIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '50%',
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  modeTabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  stopwatchTabLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modePanel: {
    gap: 12,
  },
  modePanelVisible: {
    display: 'flex',
  },
  modePanelHidden: {
    display: 'none',
  },
  tabsOuter: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 3,
  },
  tabsTrack: {
    flexDirection: 'row',
    position: 'relative',
    height: 34,
    overflow: 'hidden',
  },
  activeIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '33.3333%',
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 13,
    letterSpacing: 0.3,
  },
  heroChassis: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: 12,
  },
  dialWell: {
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingVertical: 16,
    paddingHorizontal: 12,
    gap: 14,
  },
  dialContainer: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dialPerimeterRing: {
    position: 'absolute',
    width: DIAL_SIZE - 8,
    height: DIAL_SIZE - 8,
    borderRadius: (DIAL_SIZE - 8) / 2,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  dialRingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    gap: 3,
  },
  clockOverlayPressed: {
    opacity: 0.72,
  },
  clockDigits: {
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: 1,
  },
  clockDigitsCompact: {
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: 0.5,
  },
  statusTag: {
    fontSize: 11,
    letterSpacing: 0.5,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  presetText: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  customEditorWrap: {
    width: '100%',
    maxWidth: 292,
    gap: 6,
  },
  customEditorRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 7,
  },
  customInputBox: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    paddingHorizontal: 11,
    justifyContent: 'center',
  },
  customInput: {
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 6,
    letterSpacing: 0.5,
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  applyBtnContent: {
    paddingHorizontal: 14,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  closeCustomBtn: {
    width: 36,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customErrorText: {
    fontSize: 11,
    textAlign: 'center',
  },
  chassisDivider: {
    height: 1,
    width: '100%',
  },
  cycleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  towersWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  cycleCountText: {
    fontSize: 12,
    marginBottom: 2,
  },
  todayWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  todayLabel: {
    fontSize: 12,
  },
  todayValue: {
    fontSize: 12,
  },
  focusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  focusTextHit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catDot: {
    width: 7,
    height: 7,
    borderRadius: 1.5,
  },
  linkedTitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  quickDoneBtn: {
    width: 30,
    height: 30,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFocusHit: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 2,
  },
  emptyFocusLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  sideControlBtn: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnWrap: {
    flex: 1,
  },
  primaryBtn: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  quickCapturePill: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickCaptureText: {
    fontSize: 12.5,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
});
