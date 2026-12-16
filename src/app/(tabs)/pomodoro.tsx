import { isUltraTheme } from '@/types/todo';
import { ultraSurface } from '@/theme/ultraMaterial';
import { useTourAnchor } from '@/components/onboarding/tourAnchor';
import { LIQUID_DOCK_CLEARANCE } from '@/theme/glassTokens';
import { usePathname } from 'expo-router';
import { Game2048Modal } from '@/components/games/Game2048Modal';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Platform,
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
import { ModuleBadge } from '@/components/icons/ModuleBadge';
import { FocusCompleteModal } from '@/components/pomodoro/FocusCompleteModal';
import { StopwatchPanel } from '@/components/pomodoro/StopwatchPanel';
import { MaterialEdge } from '@/components/ui/MaterialEdge';
import type { FlightNode } from '@/components/nav/FocusTaskFlight';
import { TaskPickerModal } from '@/components/pomodoro/TaskPickerModal';
import { ProBadge } from '@/components/pro/ProBadge';
import { QuickCaptureSheet } from '@/components/todo/QuickCaptureSheet';
import { MotionReveal } from '@/components/ui/MotionReveal';
import { BevelButton } from '@/components/ui/BevelBox';
import { useAppData, usePomodoroSeconds } from '@/context/AppDataContext';
import { useSubscription } from '@/context/SubscriptionContext';
import { useI18n } from '@/i18n/useI18n';
import { MOTION_DURATIONS, MOTION_SPRINGS, useMotionPreference } from '@/theme/motion';
import { useAppTheme } from '@/theme/ThemeContext';
import {
  FONTS,
  NUMERIC_TEXT_STYLE,
  MIN_TOUCH_TARGET,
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

type FocusInstrumentMode = 'pomodoro' | 'stopwatch';

function getPresetMinutesForPhase(preset: PomodoroPreset, phase: PomodoroPhase): number {
  if (phase === 'odak') return preset.focusMinutes;
  if (phase === 'kisa_mola') return preset.shortBreakMinutes;
  return preset.longBreakMinutes;
}

export default function PomodoroScreen({
  countdownFocusRequest = null,
  onConsumeCountdownFocus,
  flightAnchor,
  hiddenFlightTask,
}: {
  countdownFocusRequest?: number | null;
  onConsumeCountdownFocus?: (id: number) => void;
  flightAnchor?: (node: FlightNode | null) => void;
  hiddenFlightTask?: string;
}) {
  const isFocusTabActive = usePathname() === '/pomodoro';
  const { palette, lightPalette, darkPalette, settings, themeProgress, toggleThemeMode } = useAppTheme();
  const ultra = isUltraTheme(settings.themeMode);
  const liquidWeb = Platform.OS === 'web' && (settings.liquidGlass || ultra);
  const matte = !settings.liquidGlass && !ultra;
  const modeAnchor = useTourAnchor('focus-mode');
  const watchAnchor = useTourAnchor('stopwatch');
  const taskAnchor = useTourAnchor('focus-task');
  const dialAnchor = useTourAnchor('focus-dial');
  const { t } = useI18n();
  const { reducedMotion } = useMotionPreference();
  const { isPro } = useSubscription();
  const {
    todos,
    addTodo,
    openSettings,
    timerReady,
    timerStorageWarning,
    preset,
    phase,
    customDurationMinutes,
    isRunning,
    hasActiveTimerProgress,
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
  const focusTaskAnchor = useCallback((node: FlightNode | null) => {
    taskAnchor(node);
    if (instrumentMode !== 'pomodoro') return;
    flightAnchor?.(node);
  }, [flightAnchor, instrumentMode, taskAnchor]);
  const remainingSeconds = usePomodoroSeconds(isFocusTabActive && instrumentMode === 'pomodoro');
  const [pickerSource, setPickerSource] = useState<'manual' | 'countdown' | null>(null);
  const lastCountdownFocus = useRef<number | null>(null);
  const openManualPicker = useCallback(() => setPickerSource('manual'), []);
  const closeTaskPicker = useCallback(() => setPickerSource(null), []);



  useEffect(() => {
    if (pickerSource !== 'countdown' || (isFocusTabActive && !hasActiveTimerProgress)) return;
    let valid = true;
    queueMicrotask(() => {
      if (valid) setPickerSource((current) => current === 'countdown' ? null : current);
    });
    return () => { valid = false; };
  }, [hasActiveTimerProgress, isFocusTabActive, pickerSource]);

  const handleFocusedTaskSelection = useCallback((id: string | null) => {
    if (pickerSource === 'countdown' && (!isFocusTabActive || hasActiveTimerProgress)) return;
    setFocusedTodoId(id);
  }, [hasActiveTimerProgress, isFocusTabActive, pickerSource, setFocusedTodoId]);
  // Sıfırlama ilerlemeyi siler: ilerleme varsa ikinci dokunuşla onayla.
  const [resetArmed, setResetArmed] = useState(false);
  const resetArmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (resetArmTimer.current) clearTimeout(resetArmTimer.current);
  }, []);
  const resetConfirming = resetArmed && hasActiveTimerProgress;
  const handleResetPress = useCallback(() => {
    if (resetArmTimer.current) clearTimeout(resetArmTimer.current);
    resetArmTimer.current = null;
    if (!hasActiveTimerProgress || resetConfirming) {
      setResetArmed(false);
      resetTimer();
      return;
    }
    void triggerSelectHaptic(settings.hapticsEnabled);
    setResetArmed(true);
    resetArmTimer.current = setTimeout(() => setResetArmed(false), 3500);
  }, [hasActiveTimerProgress, resetConfirming, resetTimer, settings.hapticsEnabled]);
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
  const selectInstrument = useCallback((next: FocusInstrumentMode, feedback = true) => {
    if (modeRef.current === next) return;
    modeRef.current = next;
    cancelAnimation(instrumentArrival);
    instrumentArrival.set(reducedMotion ? 1 : 0);
    if (!reducedMotion) instrumentArrival.set(withTiming(1, { duration: 205, easing: Easing.out(Easing.cubic) }));
    if (feedback) {
      void triggerSelectHaptic(settings.hapticsEnabled);
    }
    setInstrumentMode(next);
  }, [instrumentArrival, reducedMotion, settings.hapticsEnabled]);

  useEffect(() => {
    if (!isFocusTabActive || countdownFocusRequest === null || lastCountdownFocus.current === countdownFocusRequest) {
      return;
    }
    lastCountdownFocus.current = countdownFocusRequest;
    onConsumeCountdownFocus?.(countdownFocusRequest);
    selectInstrument('pomodoro', false);
    // Never redirect an existing focus session to a different task.
    setPickerSource(hasActiveTimerProgress ? null : 'countdown');
  }, [countdownFocusRequest, hasActiveTimerProgress, isFocusTabActive, onConsumeCountdownFocus, selectInstrument]);

  const phaseIndicator = useSharedValue(0);
  const dialBreath = useSharedValue(0);

  const sortedPresets = useMemo(
    () => [...POMODORO_PRESETS].sort((a, b) => a.focusMinutes - b.focusMinutes),
    []
  );

  const lightBg = lightPalette.bg;
  const darkBg = darkPalette.bg;

  const screenBgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(themeProgress.value, [0, 1], [lightBg, darkBg]),
  }), [darkBg, lightBg, themeProgress]);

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
    <Animated.View style={[styles.safeArea, !liquidWeb && !ultra && screenBgStyle]}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.scrollContent, liquidWeb && { paddingBottom: 24 + LIQUID_DOCK_CLEARANCE }]}
        >
          {/* Minimalist Donanım-Enstrüman Üst Çubuğu (Liste başlığından ayrışan açık düzen) */}
          <View style={styles.instrumentTopBar}>
            <View style={styles.brandRow}>
              <ModuleBadge kind="focus" palette={palette} accent={phaseAccent} running={isRunning} />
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
                tourAnchor="2048"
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
            <View ref={modeAnchor} collapsable={false} style={styles.modeTabsTrack}>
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
                ref={watchAnchor}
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
              displayActive={isFocusTabActive && instrumentMode === 'stopwatch'}
              focusedTodoTitle={focusedTodo?.title ?? null}
              onOpenTaskPicker={openManualPicker}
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

          {/* Çalışılan görev sayacın üstünde görünür; yeni seans tetiklemez. */}
          <View
            ref={focusTaskAnchor}
            collapsable={false}
            {...ultraSurface(palette.mode, 'card')} testID="focus-linked-task"
            style={[
              styles.focusRow,
              focusedTodo && focusedTodo.id === hiddenFlightTask ? { opacity: 0 } : null,
              {
                backgroundColor: matte && focusedTodo && !focusedTodo.completed ? palette.surfaceElevated : palette.surface,
                borderColor: matte && focusedTodo && !focusedTodo.completed ? palette.brand.primaryBorder : palette.borderSubtle,
              },
            ]}
          >
            {matte && focusedTodo && !focusedTodo.completed &&
              <MaterialEdge light={palette.bevelLight} shade={palette.bevelDark} strength={palette.isDark ? .54 : .64} />}
            {focusedTodo ? (
              <>
                <Pressable accessibilityRole="button"
                  accessibilityLabel={t(`Odak görevi: ${focusedTodo.title}. Değiştir.`, `Focus task: ${focusedTodo.title}. Change task.`)}
                  onPress={openManualPicker} style={styles.focusTextHit}>
                  <View style={[styles.catDot, { backgroundColor: focusedAccent }]} />
                  <View style={styles.focusCopy}>
                  <Text style={[styles.focusEyebrow, { color: palette.inkMuted, fontFamily: FONTS.uiSemiBold }]}>
                    {t('ODAK GÖREVİ', 'FOCUS TASK')}
                  </Text>
                  <Text
                    numberOfLines={2}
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
                  </View>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={focusedTodo.completed ? t('Görevi açık olarak işaretle', 'Mark linked task incomplete') : t('Odaklanılan görevi tamamla', 'Complete linked task')}
                  onPress={() => toggleTodo(focusedTodo.id)}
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
                onPress={openManualPicker}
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

          {/* Mat Grafit / Fildişi Donanım Kadran Gövdesi */}
          <View {...ultraSurface(palette.mode, 'hero')}
            style={[
              styles.heroChassis,
              !matte && shadows.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            {/* Gömülü Mat Kadran Kuyusu (bgSecondary inside surface) */}
            <View {...ultraSurface(palette.mode, 'recessed')}
              style={[
                styles.dialWell,
                {
                  backgroundColor: palette.bgSecondary,
                  borderColor: palette.borderSubtle,
                },
              ]}
            >
              <View ref={dialAnchor} collapsable={false} style={styles.dialContainer}>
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
                    precisionFinish={{ rim: palette.bevelOutline, tickEdge: palette.bevelLight, dark: palette.isDark }}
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
                      : hasActiveTimerProgress ? t('Duraklatıldı', 'Paused') : t(currentTab.idleTr, currentTab.idleEn)}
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

          {timerStorageWarning ? (
            <Text accessibilityLiveRegion="polite" style={{ color: palette.inkMuted, fontFamily: FONTS.ui, paddingVertical: 6 }}>
              {t('Sayaç cihazda kaydedilemiyor. Uygulamayı kapatırsan süre kaybolabilir.', 'The timer can’t be saved on this device. Closing the app may lose your progress.')}
            </Text>
          ) : null}
          {resetConfirming ? (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: palette.danger, fontFamily: FONTS.ui, paddingVertical: 4, textAlign: 'center' }}>
              {t('Bu süre silinecek. Sıfırlamak için tekrar dokun.', 'This progress will be lost. Tap again to reset.')}
            </Text>
          ) : null}
          {/* Başparmak Bölgesi Donanım Kontrol Güvertesi */}
          <View style={styles.controlsRow}>
            <BevelButton
              accessibilityLabel={resetConfirming ? t('Sıfırlamayı onayla', 'Confirm reset') : t('Sayacı sıfırla', 'Reset timer')}
              variant={matte ? 'flat' : 'raised'}
              disabled={!timerReady}
              backgroundColor={resetConfirming ? palette.dangerSoft : palette.surface}
              pressedBackgroundColor={palette.surfaceInteractive}
              onPress={handleResetPress}
              contentStyle={styles.sideControlBtn}
            >
              <ResetPixelIcon size={18} color={resetConfirming ? palette.danger : palette.ink} />
            </BevelButton>

            <BevelButton
              accessibilityLabel={
                !timerReady ? t('Sayaç yükleniyor', 'Loading timer') : isRunning ? t('Sayacı duraklat', 'Pause timer') : hasActiveTimerProgress ? t('Sayaca devam et', 'Resume timer') : t('Sayacı başlat', 'Start timer')
              }
              onPress={handleStartOrPause}
              testID="focus-primary-control"
              tourAnchor="focus-start"
              disabled={!timerReady}
              backgroundColor={phaseAccent}
              pressedBackgroundColor={phasePressedAccent}
              style={[
                styles.primaryBtnWrap,
                matte ? shadows.card : shadows.elevated,
                { borderColor: phaseBorder },
              ]}
              contentStyle={styles.primaryBtn}
            >
              {matte && <MaterialEdge light={palette.brand.onPrimary} shade={palette.bevelDark} strength={.24} inset={10} />}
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
                {!timerReady ? t('Yükleniyor', 'Loading') : isRunning ? t('Duraklat', 'Pause') : hasActiveTimerProgress ? t('Devam et', 'Resume') : t('Başlat', 'Start')}
              </Text>
            </BevelButton>

            <BevelButton
              accessibilityLabel={t('Sonraki aşamaya geç', 'Skip to next phase')}
              variant={matte ? 'flat' : 'raised'}
              disabled={!timerReady}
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
          visible={pickerSource === 'manual' || (pickerSource === 'countdown' && isFocusTabActive && !hasActiveTimerProgress)}
          todos={todos}
          selectedId={focusedTodo?.id ?? null}
          onSelect={handleFocusedTaskSelection}
          onClose={closeTaskPicker}
        />

        <QuickCaptureSheet
          visible={quickCaptureOpen}
          onClose={() => setQuickCaptureOpen(false)}
          onCapture={(title) => {
            return addTodo({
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
          onCompleteLinkedTodo={(id) => toggleTodo(id, true)}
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
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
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
    paddingHorizontal: 10,
    paddingVertical: 3,
    gap: 8,
  },
  focusTextHit: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: 0,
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
  focusCopy: { flex: 1, minWidth: 0, gap: 2, paddingVertical: 4 },
  focusEyebrow: { fontSize: 9.5, letterSpacing: 0.6 },
  linkedTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  quickDoneBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFocusHit: {
    minHeight: MIN_TOUCH_TARGET,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
