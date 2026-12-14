import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Easing,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import type { AppLanguage } from '@/i18n/core';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '@/storage/todoStorage';
import { PALETTES, type Palette } from '@/theme/tokens';
import type { SystemSettings, ThemeMode } from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';

const THEME_TRANSITION_DURATION_MS = 220;

interface ThemeContextValue {
  palette: Palette;
  settings: SystemSettings;
  settingsLoaded: boolean;
  /** 0 = Fildişi Açık (klasik), 1 = Koyu temalar (bios / amber / sage) */
  themeProgress: SharedValue<number>;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  toggleCrt: () => void;
  toggleHaptics: () => void;
  toggleSound: () => void;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const reducedMotion = Boolean(useReducedMotion());
  const themeProgress = useSharedValue(PALETTES[DEFAULT_SETTINGS.themeMode].isDark ? 1 : 0);
  const hasSyncedInitialThemeRef = useRef(false);
  const lastDarkModeRef = useRef<ThemeMode>('bios');

  useEffect(() => {
    let active = true;
    loadSettings().then((loaded) => {
      if (active) {
        setSettings(loaded);
        setSettingsLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;
    const isDarkTheme = PALETTES[settings.themeMode].isDark;
    if (isDarkTheme) {
      lastDarkModeRef.current = settings.themeMode;
    }
    const target = isDarkTheme ? 1 : 0;

    if (!hasSyncedInitialThemeRef.current || reducedMotion) {
      hasSyncedInitialThemeRef.current = true;
      themeProgress.set(target);
      return;
    }

    themeProgress.set(
      withTiming(target, {
        duration: THEME_TRANSITION_DURATION_MS,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [reducedMotion, settings.themeMode, settingsLoaded, themeProgress]);

  const updateSettings = useCallback((updater: (prev: SystemSettings) => SystemSettings) => {
    setSettings((prev) => {
      const next = updater(prev);
      void saveSettings(next);
      return next;
    });
  }, []);

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      if (PALETTES[mode].isDark) {
        lastDarkModeRef.current = mode;
      }
      updateSettings((prev) => ({ ...prev, themeMode: mode }));
    },
    [settings.hapticsEnabled, settings.soundEnabled, updateSettings]
  );

  const toggleThemeMode = useCallback(() => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    updateSettings((prev) => {
      if (prev.themeMode === 'klasik') {
        const nextDark = lastDarkModeRef.current !== 'klasik' ? lastDarkModeRef.current : 'bios';
        return { ...prev, themeMode: nextDark };
      }
      lastDarkModeRef.current = prev.themeMode;
      return { ...prev, themeMode: 'klasik' };
    });
  }, [settings.hapticsEnabled, settings.soundEnabled, updateSettings]);

  const toggleCrt = useCallback(() => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    updateSettings((prev) => ({ ...prev, crtEnabled: !prev.crtEnabled }));
  }, [settings.hapticsEnabled, settings.soundEnabled, updateSettings]);

  const toggleHaptics = useCallback(() => {
    void playSoundEffect('click', settings.soundEnabled);
    updateSettings((prev) => {
      const nextEnabled = !prev.hapticsEnabled;
      if (nextEnabled) {
        void triggerSelectHaptic(true);
      }
      return { ...prev, hapticsEnabled: nextEnabled };
    });
  }, [settings.soundEnabled, updateSettings]);

  const toggleSound = useCallback(() => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    updateSettings((prev) => {
      const nextEnabled = !prev.soundEnabled;
      if (nextEnabled) {
        void playSoundEffect('click', true);
      }
      return { ...prev, soundEnabled: nextEnabled };
    });
  }, [settings.hapticsEnabled, updateSettings]);

  const setLanguage = useCallback(
    (language: AppLanguage) => {
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      updateSettings((prev) => ({ ...prev, language }));
    },
    [settings.hapticsEnabled, settings.soundEnabled, updateSettings]
  );

  const toggleLanguage = useCallback(() => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    updateSettings((prev) => ({
      ...prev,
      language: prev.language === 'tr' ? 'en' : 'tr',
    }));
  }, [settings.hapticsEnabled, settings.soundEnabled, updateSettings]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      palette: PALETTES[settings.themeMode],
      settings,
      settingsLoaded,
      themeProgress,
      setThemeMode,
      toggleThemeMode,
      toggleCrt,
      toggleHaptics,
      toggleSound,
      setLanguage,
      toggleLanguage,
    }),
    [
      settings,
      settingsLoaded,
      themeProgress,
      setThemeMode,
      toggleThemeMode,
      toggleCrt,
      toggleHaptics,
      toggleSound,
      setLanguage,
      toggleLanguage,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used inside ThemeProvider');
  }
  return ctx;
}
