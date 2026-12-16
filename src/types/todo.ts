export type CategoryId = 'genel' | 'is' | 'kisisel' | 'acil';

export type PriorityLevel = 'dusuk' | 'orta' | 'yuksek';

export type StatusFilter = 'tumu' | 'aktif' | 'tamamlanan';

export type SortOrder = 'oncelik' | 'tarih';

export const THEME_MODES = ['klasik', 'bios', 'amber', 'sage', 'lilac', 'peach', 'rose', 'liquid', 'ultra-liquid', 'ultra-liquid-light'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export const ULTRA_THEME_MODES = ['ultra-liquid', 'ultra-liquid-light'] as const;

export function isUltraTheme(mode: ThemeMode): mode is (typeof ULTRA_THEME_MODES)[number] {
  return mode === 'ultra-liquid' || mode === 'ultra-liquid-light';
}

export const PRO_THEME_MODES: readonly ThemeMode[] = ['amber', 'sage'] as const;

export function isProThemeMode(mode: ThemeMode): boolean {
  return PRO_THEME_MODES.includes(mode);
}

export type PomodoroPhase = 'odak' | 'kisa_mola' | 'uzun_mola';

export type TodoSchedule = 'today' | 'tomorrow' | 'someday';

export interface TodoSubtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TodoItem {
  id: string;
  title: string;
  note?: string;
  starterTextCustomized?: true;
  category: CategoryId;
  priority: PriorityLevel;
  completed: boolean;
  createdAt: number;
  completedAt?: number;
  pomodoroCount?: number;
  lastPomodoroReceiptId?: string;
  subtasks?: TodoSubtask[];
  schedule?: TodoSchedule;
}

export const SCHEDULE_LIST: { id: TodoSchedule; label: string }[] = [
  { id: 'today', label: 'Bugün' },
  { id: 'tomorrow', label: 'Yarın' },
  { id: 'someday', label: 'Sonra' },
];

export type MotionMode = 'smooth' | 'system';

export function normalizeMotionMode(value: unknown): MotionMode {
  return value === 'system' ? 'system' : 'smooth';
}

export function shouldReduceMotion(mode: MotionMode, systemReduced: boolean): boolean {
  return mode === 'system' && systemReduced;
}

/** Preserve the look of existing Crystal installs without enabling optics for other saved palettes. */
export function normalizeGlassFinish(value: unknown, mode: ThemeMode): boolean {
  return typeof value === 'boolean' ? value : mode === 'liquid';
}

export interface SystemSettings {
  liquidGlass: boolean;
  themeMode: ThemeMode;
  crtEnabled: boolean;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  motionMode: MotionMode;
  language: 'tr' | 'en';
}

export interface TodoFilterState {
  status: StatusFilter;
  category: CategoryId | 'hepsi';
  query: string;
  schedule?: TodoSchedule | 'hepsi';
}

export interface PomodoroPreset {
  id: string;
  label: string;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
}

export interface PomodoroDailyStats {
  lastPomodoroReceiptId?: string;
  dateKey: string;
  completedSessions: number;
  totalFocusMinutes: number;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  slotCode: string;
  colorKey: 'primary' | 'violet' | 'success' | 'danger';
}

export interface PriorityMeta {
  id: PriorityLevel;
  label: string;
  bars: 1 | 2 | 3;
  colorKey: 'inkMuted' | 'warning' | 'danger';
}

export const CATEGORY_LIST: CategoryMeta[] = [
  { id: 'genel', label: 'Genel', slotCode: 'S1', colorKey: 'primary' },
  { id: 'is', label: 'İş', slotCode: 'S2', colorKey: 'violet' },
  { id: 'kisisel', label: 'Kişisel', slotCode: 'S3', colorKey: 'success' },
  { id: 'acil', label: 'Acil', slotCode: 'S4', colorKey: 'danger' },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = {
  genel: CATEGORY_LIST[0],
  is: CATEGORY_LIST[1],
  kisisel: CATEGORY_LIST[2],
  acil: CATEGORY_LIST[3],
};

export const PRIORITY_LIST: PriorityMeta[] = [
  { id: 'dusuk', label: 'Düşük', bars: 1, colorKey: 'inkMuted' },
  { id: 'orta', label: 'Orta', bars: 2, colorKey: 'warning' },
  { id: 'yuksek', label: 'Yüksek', bars: 3, colorKey: 'danger' },
];

export const PRIORITY_MAP: Record<PriorityLevel, PriorityMeta> = {
  dusuk: PRIORITY_LIST[0],
  orta: PRIORITY_LIST[1],
  yuksek: PRIORITY_LIST[2],
};

export const POMODORO_PRESETS: PomodoroPreset[] = [
  { id: 'klasik', label: '25 / 5', focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15 },
  { id: 'derin', label: '50 / 10', focusMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 20 },
  { id: 'hizli', label: '15 / 3', focusMinutes: 15, shortBreakMinutes: 3, longBreakMinutes: 10 },
];

export const POMODORO_PHASE_LIST: {
  id: PomodoroPhase;
  label: string;
  statusIdle: string;
  statusRunning: string;
}[] = [
  {
    id: 'odak',
    label: 'ODAK',
    statusIdle: 'HAZIR // ODAK SLOTU',
    statusRunning: 'ODAKLANILIYOR...',
  },
  {
    id: 'kisa_mola',
    label: 'KISA MOLA',
    statusIdle: 'HAZIR // KISA MOLA',
    statusRunning: 'KISA MOLA SÜRÜYOR...',
  },
  {
    id: 'uzun_mola',
    label: 'UZUN MOLA',
    statusIdle: 'HAZIR // UZUN MOLA',
    statusRunning: 'UZUN MOLA SÜRÜYOR...',
  },
];
