import AsyncStorage from '@react-native-async-storage/async-storage';
import { isValidLanguage, type AppLanguage } from '@/i18n/core';
import type { PomodoroDailyStats, SystemSettings, ThemeMode, TodoItem } from '@/types/todo';
import { getLocalDateKey } from '@/utils/pomodoroHelpers';
import { createStarterTodos } from '@/utils/todoHelpers';

const TODOS_STORAGE_KEY = '@ps1_gorev_karti/todos_v1';
const SEEDED_STORAGE_KEY = '@ps1_gorev_karti/seeded_v1';
const SETTINGS_STORAGE_KEY = '@ps1_gorev_karti/settings_v1';
const POMODORO_STATS_KEY = '@ps1_gorev_karti/pomodoro_stats_v1';

export const DEFAULT_SETTINGS: SystemSettings = {
  themeMode: 'klasik',
  crtEnabled: true,
  hapticsEnabled: true,
  soundEnabled: true,
  language: 'en',
};

/**
 * Görevleri AsyncStorage'dan yükler; ilk açılışta örnek görevleri oluşturur.
 */
export async function loadTodos(lang?: AppLanguage): Promise<TodoItem[]> {
  try {
    const [rawTodos, seeded] = await Promise.all([
      AsyncStorage.getItem(TODOS_STORAGE_KEY),
      AsyncStorage.getItem(SEEDED_STORAGE_KEY),
    ]);

    if (rawTodos !== null) {
      const parsed = JSON.parse(rawTodos);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }

    if (!seeded) {
      const starter = createStarterTodos(Date.now(), lang ?? 'en');
      await Promise.all([
        AsyncStorage.setItem(TODOS_STORAGE_KEY, JSON.stringify(starter)),
        AsyncStorage.setItem(SEEDED_STORAGE_KEY, '1'),
      ]);
      return starter;
    }

    return [];
  } catch {
    return [];
  }
}

export async function saveTodos(todos: TodoItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(TODOS_STORAGE_KEY, JSON.stringify(todos));
  } catch {
    // Depolama hatası durumunda uygulama akışını kesme
  }
}

const VALID_THEME_MODES: readonly ThemeMode[] = ['klasik', 'bios', 'amber', 'sage'];

export async function loadSettings(): Promise<SystemSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SystemSettings>;
    const themeMode =
      typeof parsed.themeMode === 'string' &&
      VALID_THEME_MODES.includes(parsed.themeMode as ThemeMode)
        ? (parsed.themeMode as ThemeMode)
        : 'klasik';
    return {
      themeMode,
      crtEnabled: typeof parsed.crtEnabled === 'boolean' ? parsed.crtEnabled : true,
      hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      language: isValidLanguage(parsed.language) ? parsed.language : 'en',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: SystemSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Depolama hatası durumunda uygulama akışını kesme
  }
}

/**
 * Bugünün Pomodoro oturum sayacını yükler; gün değişmişse sıfırlar.
 */
export async function loadPomodoroStats(): Promise<PomodoroDailyStats> {
  const todayKey = getLocalDateKey();
  const empty: PomodoroDailyStats = {
    dateKey: todayKey,
    completedSessions: 0,
    totalFocusMinutes: 0,
  };

  try {
    const raw = await AsyncStorage.getItem(POMODORO_STATS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<PomodoroDailyStats>;
    if (parsed.dateKey !== todayKey) {
      return empty;
    }
    return {
      dateKey: todayKey,
      completedSessions:
        typeof parsed.completedSessions === 'number' ? parsed.completedSessions : 0,
      totalFocusMinutes:
        typeof parsed.totalFocusMinutes === 'number' ? parsed.totalFocusMinutes : 0,
    };
  } catch {
    return empty;
  }
}

export async function savePomodoroStats(stats: PomodoroDailyStats): Promise<void> {
  try {
    await AsyncStorage.setItem(POMODORO_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Depolama hatası durumunda akışı kesme
  }
}
