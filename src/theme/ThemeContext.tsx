import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '@/storage/todoStorage';
import { PALETTES, type Palette } from '@/theme/tokens';
import type { SystemSettings, ThemeMode } from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';

interface ThemeContextValue {
  palette: Palette;
  settings: SystemSettings;
  settingsLoaded: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  toggleCrt: () => void;
  toggleHaptics: () => void;
  toggleSound: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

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
      updateSettings((prev) => ({ ...prev, themeMode: mode }));
    },
    [settings.hapticsEnabled, settings.soundEnabled, updateSettings]
  );

  const toggleThemeMode = useCallback(() => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    updateSettings((prev) => ({
      ...prev,
      themeMode: prev.themeMode === 'klasik' ? 'bios' : 'klasik',
    }));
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

  const value = useMemo<ThemeContextValue>(
    () => ({
      palette: PALETTES[settings.themeMode],
      settings,
      settingsLoaded,
      setThemeMode,
      toggleThemeMode,
      toggleCrt,
      toggleHaptics,
      toggleSound,
    }),
    [
      settings,
      settingsLoaded,
      setThemeMode,
      toggleThemeMode,
      toggleCrt,
      toggleHaptics,
      toggleSound,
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
