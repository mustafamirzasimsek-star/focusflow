import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';
import type { CompletedSessionSummary } from '@/components/pomodoro/FocusCompleteModal';
import type { ToastState } from '@/components/ui/SaveToast';
import { useAuth } from '@/context/AuthContext';
import { translateText } from '@/i18n/core';
import { emailWebAccounts, isSupabaseConfigured } from '@/lib/supabase';
import {
  deleteCloudTodo,
  deleteCompletedCloudTodos,
  fetchCloudPomodoroSummary,
  fetchCloudTodos,
  insertCloudPomodoroSession,
  upsertCloudTodos,
} from '@/storage/cloudSync';
import {
  computeStreakDays,
  loadFocusHistory,
  recordFocusHistoryEntry,
  saveFocusHistory,
  type FocusHistoryMap,
} from '@/storage/focusHistoryStorage';
import {
  appendSessionLogEntry,
  loadSessionLog,
  saveSessionLog,
  type FocusSessionLogEntry,
} from '@/storage/sessionLogStorage';
import {
  loadPomodoroStats,
  loadTodos,
  savePomodoroStats,
  saveTodos,
} from '@/storage/todoStorage';
import { useAppTheme } from '@/theme/ThemeContext';
import type { SyncStatus } from '@/types/auth';
import {
  POMODORO_PRESETS,
  type CategoryId,
  type PomodoroDailyStats,
  type PomodoroPhase,
  type PomodoroPreset,
  type PriorityLevel,
  type TodoItem,
  type TodoSchedule,
  type TodoSubtask,
} from '@/types/todo';
import {
  triggerImpactHaptic,
  triggerSelectHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import {
  clampCustomMinutes,
  computeRemainingSeconds,
  getLocalDateKey,
  getNextPomodoroPhase,
  getPhaseDurationSeconds,
  restorePomodoroTimer,
  type PomodoroTimerSnapshot,
} from '@/utils/pomodoroHelpers';
import { playSoundEffect } from '@/utils/soundEffects';
import { mergeLocalAndRemoteTodos } from '@/utils/syncHelpers';
import {
  computeMemoryStats,
  hasCustomizedStarterText,
  localizeStarterTodo,
  toggleSubtaskInList,
  type MemoryStats,
} from '@/utils/todoHelpers';
import { ensureUuid, generateUuid } from '@/utils/uuid';

interface TaskPayload {
  title: string;
  note?: string;
  category: CategoryId;
  priority: PriorityLevel;
  subtasks?: TodoSubtask[];
  schedule?: TodoSchedule;
}

interface TotalPomodoroStats {
  totalSessions: number;
  totalMinutes: number;
}

interface AppDataContextValue {
  // Todo state
  todos: TodoItem[];
  todosLoading: boolean;
  stats: MemoryStats;
  syncStatus: SyncStatus;
  syncNow: () => Promise<void>;
  addTodo: (payload: TaskPayload) => void;
  updateTodo: (id: string, payload: TaskPayload) => void;
  toggleTodo: (id: string) => void;
  toggleSubtask: (todoId: string, subtaskId: string) => void;
  deleteTodo: (id: string) => void;
  clearCompleted: () => void;
  undoLastDelete: () => void;
  exportBackupJson: () => string;

  // Toast & Settings modal
  toast: ToastState | null;
  showToast: (message: string, canUndo?: boolean) => void;
  settingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;

  // Pomodoro state
  preset: PomodoroPreset;
  phase: PomodoroPhase;
  customDurationMinutes: number | null;
  isRunning: boolean;
  remainingSeconds: number;
  totalPhaseSeconds: number;
  cycleCount: number;
  focusedTodoId: string | null;
  focusedTodo: TodoItem | null;
  dailyStats: PomodoroDailyStats;
  totalPomodoroStats: TotalPomodoroStats;
  focusHistory: FocusHistoryMap;
  sessionLog: FocusSessionLogEntry[];
  completedSessionPrompt: CompletedSessionSummary | null;
  dismissCompletedSessionPrompt: () => void;
  startBreakFromPrompt: () => void;
  hasActiveTimerProgress: boolean;
  startOrPause: () => void;
  resetTimer: () => void;
  skipPhase: () => void;
  selectPhase: (phase: PomodoroPhase) => void;
  selectPreset: (preset: PomodoroPreset) => void;
  setCustomPhaseDuration: (minutes: number) => void;
  logManualFocusMinutes: (minutes: number) => void;
  setFocusedTodoId: (id: string | null) => void;
}

const WEB_TIMER_STORAGE_KEY = '@butino/pomodoro_timer_v1';

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useAppTheme();
  const { user } = useAuth();
  const userId = emailWebAccounts ? null : user?.id ?? null;

  // --- Todo state ---
  const [storedTodos, setTodos] = useState<TodoItem[]>([]);
  const todos = useMemo(
    () => storedTodos.map((todo) => localizeStarterTodo(todo, settings.language)),
    [storedTodos, settings.language]
  );
  const [todosLoading, setTodosLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const undoSnapshotRef = useRef<TodoItem[] | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- Pomodoro state ---
  const [preset, setPreset] = useState<PomodoroPreset>(POMODORO_PRESETS[0]);
  const [phase, setPhase] = useState<PomodoroPhase>('odak');
  const [customPhaseDurations, setCustomPhaseDurations] = useState<
    Partial<Record<PomodoroPhase, number>>
  >({});
  const [isRunning, setIsRunning] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(
    getPhaseDurationSeconds('odak', POMODORO_PRESETS[0])
  );
  const [cycleCount, setCycleCount] = useState(0);
  const [focusedTodoId, setFocusedTodoId] = useState<string | null>(null);
  const [dailyStats, setDailyStats] = useState<PomodoroDailyStats>(() => ({
    dateKey: getLocalDateKey(),
    completedSessions: 0,
    totalFocusMinutes: 0,
  }));
  const [totalPomodoroStats, setTotalPomodoroStats] = useState<TotalPomodoroStats>({
    totalSessions: 0,
    totalMinutes: 0,
  });
  const [focusHistory, setFocusHistory] = useState<FocusHistoryMap>({});
  const [sessionLog, setSessionLog] = useState<FocusSessionLogEntry[]>([]);
  const [completedSessionPrompt, setCompletedSessionPrompt] =
    useState<CompletedSessionSummary | null>(null);

  const endTimestampRef = useRef<number | null>(null);
  const [webTimerRestored, setWebTimerRestored] = useState(false);

  const customDurationMinutes = customPhaseDurations[phase] ?? null;

  const latestRef = useRef({
    todos,
    phase,
    preset,
    customPhaseDurations,
    cycleCount,
    focusedTodoId,
    focusHistory,
    userId,
    language: settings.language,
    hapticsEnabled: settings.hapticsEnabled,
    soundEnabled: settings.soundEnabled,
  });

  useEffect(() => {
    latestRef.current = {
      todos,
      phase,
      preset,
      customPhaseDurations,
      cycleCount,
      focusedTodoId,
      focusHistory,
      userId,
      language: settings.language,
      hapticsEnabled: settings.hapticsEnabled,
      soundEnabled: settings.soundEnabled,
    };
  }, [
    todos,
    phase,
    preset,
    customPhaseDurations,
    cycleCount,
    focusedTodoId,
    focusHistory,
    userId,
    settings.language,
    settings.hapticsEnabled,
    settings.soundEnabled,
  ]);

  // Keep the offline web timer in this tab without touching account sync.
  useEffect(() => {
    if (Platform.OS !== 'web' || (isSupabaseConfigured && !emailWebAccounts) || typeof window === 'undefined') return;
    let active = true;
    // Restore after mount so the first render matches the static web export.
    queueMicrotask(() => {
      if (!active) return;
      try {
        const timer = restorePomodoroTimer(
          window.sessionStorage.getItem(WEB_TIMER_STORAGE_KEY),
          POMODORO_PRESETS
        );
        if (timer) {
          setPhase(timer.phase);
          setPreset(timer.preset);
          setCustomPhaseDurations(timer.customDurations);
          setCycleCount(timer.cycleCount);
          setFocusedTodoId(timer.focusedTodoId);
          endTimestampRef.current = timer.endTimestamp;
          setRemainingSeconds(timer.remainingSeconds);
          setIsRunning(timer.endTimestamp !== null);
        }
      } catch {
        // The timer still works in browsers that disallow session storage.
      }
      setWebTimerRestored(true);
    });
    return () => { active = false; };
  }, []);

  // While running, only the deadline is persistent; there is no write per tick.
  const pausedSeconds = isRunning ? null : remainingSeconds;
  useEffect(() => {
    if (!webTimerRestored) return;
    const snapshot: PomodoroTimerSnapshot = {
      phase,
      presetId: preset.id,
      customDurations: customPhaseDurations,
      cycleCount,
      focusedTodoId,
      endTimestamp: isRunning ? endTimestampRef.current : null,
      pausedSeconds,
    };
    try {
      window.sessionStorage.setItem(WEB_TIMER_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Storage may be unavailable or full.
    }
  }, [webTimerRestored, phase, preset.id, customPhaseDurations, cycleCount, focusedTodoId, isRunning, pausedSeconds]);

  const syncWithCloud = useCallback(async (uid: string) => {
    setSyncStatus('syncing');
    try {
      const [localTodos, remoteTodos, cloudSummary] = await Promise.all([
        loadTodos(),
        fetchCloudTodos(uid),
        fetchCloudPomodoroSummary(uid),
      ]);

      const { merged, toUpload } = mergeLocalAndRemoteTodos(
        localTodos,
        remoteTodos,
        ensureUuid
      );
      if (toUpload.length > 0) {
        await upsertCloudTodos(uid, toUpload);
      }

      await Promise.all([
        saveTodos(merged),
        savePomodoroStats(cloudSummary.todayStats),
      ]);

      setTodos(merged);
      setDailyStats(cloudSummary.todayStats);
      setTotalPomodoroStats({
        totalSessions: cloudSummary.totalSessions,
        totalMinutes: cloudSummary.totalMinutes,
      });
      setSyncStatus('synced');
    } catch {
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadTodos(),
      loadPomodoroStats(),
      loadFocusHistory(),
      loadSessionLog(),
    ]).then(([loadedTodos, loadedStats, loadedHistory, loadedSessionLog]) => {
      if (!active) return;
      setTodos(loadedTodos);
      setDailyStats(loadedStats);
      setTotalPomodoroStats({
        totalSessions: loadedStats.completedSessions,
        totalMinutes: loadedStats.totalFocusMinutes,
      });
      setFocusHistory(loadedHistory);
      setSessionLog(loadedSessionLog);
      setTodosLoading(false);

      if (userId) {
        void syncWithCloud(userId);
      } else {
        setSyncStatus('local');
      }
    });

    return () => {
      active = false;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [userId, syncWithCloud]);

  const syncNow = useCallback(async () => {
    if (!userId) return;
    await syncWithCloud(userId);
  }, [userId, syncWithCloud]);

  const openSettings = useCallback(() => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setSettingsOpen(true);
  }, [settings.hapticsEnabled, settings.soundEnabled]);

  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const showToast = useCallback((message: string, canUndo = false) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, canUndo });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      undoSnapshotRef.current = null;
    }, 3200);
  }, []);

  const commitTodos = useCallback((updater: (prev: TodoItem[]) => TodoItem[]) => {
    setTodos((prev) => {
      const next = updater(prev);
      void saveTodos(next);
      return next;
    });
  }, []);

  const runCloudTask = useCallback((fn: () => Promise<void>) => {
    if (!latestRef.current.userId) return;
    setSyncStatus('syncing');
    fn()
      .then(() => setSyncStatus('synced'))
      .catch(() => setSyncStatus('error'));
  }, []);

  // --- Todo Actions ---
  const addTodo = useCallback(
    (payload: TaskPayload) => {
      void triggerSuccessHaptic(settings.hapticsEnabled);
      void playSoundEffect('complete', settings.soundEnabled);
      const newTodo: TodoItem = {
        id: generateUuid(),
        title: payload.title,
        note: payload.note,
        category: payload.category,
        priority: payload.priority,
        subtasks: payload.subtasks,
        schedule: payload.schedule ?? 'today',
        completed: false,
        createdAt: Date.now(),
        pomodoroCount: 0,
      };
      commitTodos((prev) => [newTodo, ...prev]);
      if (userId) {
        runCloudTask(() => upsertCloudTodos(userId, [newTodo]));
      }
      showToast(translateText(settings.language, 'Görev kaydedildi', 'Task saved'));
    },
    [
      settings.language,
      settings.hapticsEnabled,
      settings.soundEnabled,
      commitTodos,
      userId,
      runCloudTask,
      showToast,
    ]
  );

  const updateTodo = useCallback(
    (id: string, payload: TaskPayload) => {
      void triggerSuccessHaptic(settings.hapticsEnabled);
      void playSoundEffect('complete', settings.soundEnabled);
      let updatedItem: TodoItem | null = null;
      commitTodos((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          updatedItem = {
            ...item,
            ...(hasCustomizedStarterText(item, payload, settings.language) ? { starterTextCustomized: true } : {}),
            title: payload.title,
            note: payload.note,
            category: payload.category,
            priority: payload.priority,
            subtasks: payload.subtasks,
            schedule: payload.schedule,
          };
          return updatedItem;
        })
      );
      if (userId && updatedItem) {
        const target = updatedItem;
        runCloudTask(() => upsertCloudTodos(userId, [target]));
      }
      showToast(translateText(settings.language, 'Görev güncellendi', 'Task updated'));
    },
    [
      settings.language,
      settings.hapticsEnabled,
      settings.soundEnabled,
      commitTodos,
      userId,
      runCloudTask,
      showToast,
    ]
  );

  const toggleTodo = useCallback(
    (id: string) => {
      const target = todos.find((t) => t.id === id);
      const completing = target ? !target.completed : false;

      if (completing) {
        void triggerSuccessHaptic(settings.hapticsEnabled);
        void playSoundEffect('complete', settings.soundEnabled);
      } else {
        void triggerSelectHaptic(settings.hapticsEnabled);
        void playSoundEffect('click', settings.soundEnabled);
      }

      let updatedItem: TodoItem | null = null;
      commitTodos((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextCompleted = !item.completed;
          updatedItem = {
            ...item,
            completed: nextCompleted,
            completedAt: nextCompleted ? Date.now() : undefined,
          };
          return updatedItem;
        })
      );

      if (userId && updatedItem) {
        const synced = updatedItem;
        runCloudTask(() => upsertCloudTodos(userId, [synced]));
      }

      if (completing) {
        showToast(translateText(settings.language, 'Görev tamamlandı', 'Task completed'));
      }
    },
    [
      todos,
      settings.language,
      settings.hapticsEnabled,
      settings.soundEnabled,
      commitTodos,
      userId,
      runCloudTask,
      showToast,
    ]
  );

  const toggleSubtask = useCallback(
    (todoId: string, subtaskId: string) => {
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      commitTodos((prev) =>
        prev.map((item) => {
          if (item.id !== todoId) return item;
          return {
            ...item,
            subtasks: toggleSubtaskInList(item.subtasks ?? [], subtaskId),
          };
        })
      );
    },
    [settings.hapticsEnabled, settings.soundEnabled, commitTodos]
  );

  const deleteTodo = useCallback(
    (id: string) => {
      void triggerImpactHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      setTodos((prev) => {
        undoSnapshotRef.current = prev;
        const next = prev.filter((item) => item.id !== id);
        void saveTodos(next);
        return next;
      });
      setFocusedTodoId((prevId) => (prevId === id ? null : prevId));
      if (userId) {
        runCloudTask(() => deleteCloudTodo(userId, id));
      }
      showToast(translateText(settings.language, 'Görev silindi', 'Task deleted'), true);
    },
    [settings.language, settings.hapticsEnabled, settings.soundEnabled, userId, runCloudTask, showToast]
  );

  const clearCompleted = useCallback(() => {
    void triggerImpactHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setTodos((prev) => {
      undoSnapshotRef.current = prev;
      const next = prev.filter((item) => !item.completed);
      void saveTodos(next);
      return next;
    });
    if (userId) {
      runCloudTask(() => deleteCompletedCloudTodos(userId));
    }
    showToast(
      translateText(settings.language, 'Tamamlananlar temizlendi', 'Completed tasks cleared'),
      true
    );
  }, [settings.language, settings.hapticsEnabled, settings.soundEnabled, userId, runCloudTask, showToast]);

  const undoLastDelete = useCallback(() => {
    const snapshot = undoSnapshotRef.current;
    if (!snapshot) return;
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setTodos(snapshot);
    void saveTodos(snapshot);
    if (userId) {
      runCloudTask(() => upsertCloudTodos(userId, snapshot));
    }
    undoSnapshotRef.current = null;
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, [settings.hapticsEnabled, settings.soundEnabled, userId, runCloudTask]);

  // --- Pomodoro Completion & Tick ---
  const completeCurrentPhase = useCallback(
    (awardProgress: boolean) => {
      const {
        todos: curTodos,
        phase: curPhase,
        preset: curPreset,
        customPhaseDurations: curCustomDurations,
        cycleCount: curCycle,
        focusedTodoId: curFocusedId,
        focusHistory: curHistory,
        userId: curUserId,
        language: curLang,
        hapticsEnabled,
        soundEnabled,
      } = latestRef.current;

      endTimestampRef.current = null;
      setIsRunning(false);

      const { nextPhase, nextCycleCount } = getNextPomodoroPhase(curPhase, curCycle);
      const nextPhaseSeconds = getPhaseDurationSeconds(
        nextPhase,
        curPreset,
        curCustomDurations[nextPhase] ?? null
      );

      if (awardProgress) {
        void triggerSuccessHaptic(hapticsEnabled);
        void playSoundEffect('pomodoroDone', soundEnabled);

        if (curPhase === 'odak') {
          const completedFocusMinutes = curCustomDurations.odak ?? curPreset.focusMinutes;
          const todayKey = getLocalDateKey();
          const linkedTodo = curFocusedId
            ? curTodos.find((t) => t.id === curFocusedId) ?? null
            : null;

          setDailyStats((prev) => {
            const base =
              prev.dateKey === todayKey
                ? prev
                : { dateKey: todayKey, completedSessions: 0, totalFocusMinutes: 0 };
            const nextStats: PomodoroDailyStats = {
              dateKey: todayKey,
              completedSessions: base.completedSessions + 1,
              totalFocusMinutes: base.totalFocusMinutes + completedFocusMinutes,
            };
            void savePomodoroStats(nextStats);
            return nextStats;
          });

          setTotalPomodoroStats((prev) => ({
            totalSessions: prev.totalSessions + 1,
            totalMinutes: prev.totalMinutes + completedFocusMinutes,
          }));

          const nextHistory = recordFocusHistoryEntry(
            curHistory,
            todayKey,
            completedFocusMinutes,
            1
          );
          setFocusHistory(nextHistory);
          void saveFocusHistory(nextHistory);

          const logEntry: FocusSessionLogEntry = {
            id: generateUuid(),
            mode: 'pomodoro',
            minutes: completedFocusMinutes,
            todoTitle: linkedTodo?.title ?? null,
            completedAt: Date.now(),
          };
          setSessionLog((prev) => {
            const nextLog = appendSessionLogEntry(prev, logEntry);
            void saveSessionLog(nextLog);
            return nextLog;
          });

          let updatedFocused: TodoItem | null = null;
          if (curFocusedId) {
            commitTodos((prev) =>
              prev.map((item) => {
                if (item.id !== curFocusedId) return item;
                updatedFocused = {
                  ...item,
                  pomodoroCount: (item.pomodoroCount ?? 0) + 1,
                };
                return updatedFocused;
              })
            );
          }

          if (curUserId) {
            runCloudTask(async () => {
              if (updatedFocused) {
                await upsertCloudTodos(curUserId, [updatedFocused]);
              }
              await insertCloudPomodoroSession(curUserId, {
                todoId: curFocusedId,
                durationMinutes: completedFocusMinutes,
                presetId: curPreset.id,
                dateKey: todayKey,
              });
            });
          }

          const nextBreakPhase: 'kisa_mola' | 'uzun_mola' =
            nextPhase === 'uzun_mola' ? 'uzun_mola' : 'kisa_mola';

          setCompletedSessionPrompt({
            minutes: completedFocusMinutes,
            completedPhase: 'odak',
            nextPhase: nextBreakPhase,
            nextBreakMinutes: Math.max(1, Math.round(nextPhaseSeconds / 60)),
            todoId: curFocusedId,
            todoTitle: linkedTodo?.title ?? null,
            todoAlreadyCompleted: Boolean(linkedTodo?.completed),
            streakDays: computeStreakDays(nextHistory, todayKey),
          });
        }
      } else {
        void triggerSelectHaptic(hapticsEnabled);
        void playSoundEffect('click', soundEnabled);
      }

      setPhase(nextPhase);
      setCycleCount(nextCycleCount);
      setRemainingSeconds(nextPhaseSeconds);

      if (awardProgress) {
        showToast(
          curPhase === 'odak'
            ? nextPhase === 'uzun_mola'
              ? translateText(
                  curLang,
                  'Odak tamamlandı · Uzun mola hazır',
                  'Focus complete · Long break ready'
                )
              : translateText(curLang, 'Odak tamamlandı', 'Focus complete')
            : translateText(curLang, 'Mola bitti', 'Break finished')
        );
      }
    },
    [commitTodos, runCloudTask, showToast]
  );

  useEffect(() => {
    if (!isRunning || (webTimerRestored && todosLoading)) return;

    const syncTick = () => {
      const target = endTimestampRef.current;
      if (!target) return;
      const nextRemaining = computeRemainingSeconds(target);
      if (nextRemaining <= 0) {
        completeCurrentPhase(true);
      } else {
        setRemainingSeconds(nextRemaining);
      }
    };

    if (webTimerRestored) syncTick();
    const interval = setInterval(syncTick, 250);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncTick();
      }
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [isRunning, webTimerRestored, todosLoading, completeCurrentPhase]);

  const startOrPause = useCallback(() => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);

    if (isRunning) {
      if (endTimestampRef.current) {
        setRemainingSeconds(computeRemainingSeconds(endTimestampRef.current));
      }
      endTimestampRef.current = null;
      setIsRunning(false);
    } else {
      const safeRemaining =
        remainingSeconds > 0
          ? remainingSeconds
          : getPhaseDurationSeconds(phase, preset, customDurationMinutes);
      endTimestampRef.current = Date.now() + safeRemaining * 1000;
      setRemainingSeconds(safeRemaining);
      setIsRunning(true);
    }
  }, [
    isRunning,
    remainingSeconds,
    phase,
    preset,
    customDurationMinutes,
    settings.hapticsEnabled,
    settings.soundEnabled,
  ]);

  const resetTimer = useCallback(() => {
    void triggerImpactHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    endTimestampRef.current = null;
    setIsRunning(false);
    setRemainingSeconds(getPhaseDurationSeconds(phase, preset, customDurationMinutes));
  }, [phase, preset, customDurationMinutes, settings.hapticsEnabled, settings.soundEnabled]);

  const skipPhase = useCallback(() => {
    completeCurrentPhase(false);
  }, [completeCurrentPhase]);

  const selectPhase = useCallback(
    (nextPhase: PomodoroPhase) => {
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      endTimestampRef.current = null;
      setIsRunning(false);
      setPhase(nextPhase);
      setRemainingSeconds(
        getPhaseDurationSeconds(nextPhase, preset, customPhaseDurations[nextPhase] ?? null)
      );
    },
    [preset, customPhaseDurations, settings.hapticsEnabled, settings.soundEnabled]
  );

  const selectPreset = useCallback(
    (nextPreset: PomodoroPreset) => {
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      endTimestampRef.current = null;
      setIsRunning(false);
      setCustomPhaseDurations({});
      setPreset(nextPreset);
      setRemainingSeconds(getPhaseDurationSeconds(phase, nextPreset));
    },
    [phase, settings.hapticsEnabled, settings.soundEnabled]
  );

  const setCustomPhaseDuration = useCallback(
    (minutes: number) => {
      const validMinutes = clampCustomMinutes(minutes);
      if (validMinutes === null) return;
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      endTimestampRef.current = null;
      setIsRunning(false);
      setCustomPhaseDurations((prev) => ({
        ...prev,
        [phase]: validMinutes,
      }));
      setRemainingSeconds(validMinutes * 60);
      showToast(
        translateText(
          settings.language,
          `Özel süre · ${validMinutes} dk`,
          `Custom duration · ${validMinutes} min`
        )
      );
    },
    [phase, settings.language, settings.hapticsEnabled, settings.soundEnabled, showToast]
  );

  const logManualFocusMinutes = useCallback(
    (minutes: number) => {
      if (!Number.isFinite(minutes) || minutes <= 0) return;
      const safeMinutes = Math.max(1, Math.round(minutes));
      const {
        preset: curPreset,
        focusedTodoId: curFocusedId,
        userId: curUserId,
        language: curLang,
        hapticsEnabled,
        soundEnabled,
      } = latestRef.current;

      void triggerSuccessHaptic(hapticsEnabled);
      void playSoundEffect('complete', soundEnabled);

      const todayKey = getLocalDateKey();
      setDailyStats((prev) => {
        const base =
          prev.dateKey === todayKey
            ? prev
            : { dateKey: todayKey, completedSessions: 0, totalFocusMinutes: 0 };
        const nextStats: PomodoroDailyStats = {
          dateKey: todayKey,
          completedSessions: base.completedSessions + 1,
          totalFocusMinutes: base.totalFocusMinutes + safeMinutes,
        };
        void savePomodoroStats(nextStats);
        return nextStats;
      });

      setTotalPomodoroStats((prev) => ({
        totalSessions: prev.totalSessions + 1,
        totalMinutes: prev.totalMinutes + safeMinutes,
      }));

      setFocusHistory((prev) => {
        const next = recordFocusHistoryEntry(prev, todayKey, safeMinutes, 1);
        void saveFocusHistory(next);
        return next;
      });

      const linkedTodo = curFocusedId
        ? latestRef.current.todos.find((t) => t.id === curFocusedId) ?? null
        : null;
      const logEntry: FocusSessionLogEntry = {
        id: generateUuid(),
        mode: 'stopwatch',
        minutes: safeMinutes,
        todoTitle: linkedTodo?.title ?? null,
        completedAt: Date.now(),
      };
      setSessionLog((prev) => {
        const nextLog = appendSessionLogEntry(prev, logEntry);
        void saveSessionLog(nextLog);
        return nextLog;
      });

      let updatedFocused: TodoItem | null = null;
      if (curFocusedId) {
        commitTodos((prev) =>
          prev.map((item) => {
            if (item.id !== curFocusedId) return item;
            updatedFocused = {
              ...item,
              pomodoroCount: (item.pomodoroCount ?? 0) + 1,
            };
            return updatedFocused;
          })
        );
      }

      if (curUserId) {
        runCloudTask(async () => {
          if (updatedFocused) {
            await upsertCloudTodos(curUserId, [updatedFocused]);
          }
          await insertCloudPomodoroSession(curUserId, {
            todoId: curFocusedId,
            durationMinutes: safeMinutes,
            presetId: curPreset.id,
            dateKey: todayKey,
          });
        });
      }

      showToast(
        translateText(
          curLang,
          `Kronometre kaydedildi · ${safeMinutes} dk`,
          `Stopwatch logged · ${safeMinutes} min`
        )
      );
    },
    [commitTodos, runCloudTask, showToast]
  );

  const dismissCompletedSessionPrompt = useCallback(() => {
    setCompletedSessionPrompt(null);
  }, []);

  const startBreakFromPrompt = useCallback(() => {
    setCompletedSessionPrompt(null);
    const {
      phase: curPhase,
      preset: curPreset,
      customPhaseDurations: curCustomDurations,
      hapticsEnabled,
      soundEnabled,
    } = latestRef.current;
    void triggerSelectHaptic(hapticsEnabled);
    void playSoundEffect('click', soundEnabled);
    const duration = getPhaseDurationSeconds(
      curPhase,
      curPreset,
      curCustomDurations[curPhase] ?? null
    );
    endTimestampRef.current = Date.now() + duration * 1000;
    setRemainingSeconds(duration);
    setIsRunning(true);
  }, []);

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        app: 'Butino',
        version: '1.0',
        exportedAt: new Date().toISOString(),
        todos,
        dailyStats,
        focusHistory,
        sessionLog,
      },
      null,
      2
    );
  }, [todos, dailyStats, focusHistory, sessionLog]);

  const stats = useMemo(() => computeMemoryStats(todos), [todos]);
  const totalPhaseSeconds = useMemo(
    () => getPhaseDurationSeconds(phase, preset, customDurationMinutes),
    [phase, preset, customDurationMinutes]
  );
  const focusedTodo = useMemo(
    () => (focusedTodoId ? todos.find((t) => t.id === focusedTodoId) ?? null : null),
    [todos, focusedTodoId]
  );
  const hasActiveTimerProgress = isRunning || remainingSeconds < totalPhaseSeconds;

  const value = useMemo<AppDataContextValue>(
    () => ({
      todos,
      todosLoading,
      stats,
      syncStatus,
      syncNow,
      addTodo,
      updateTodo,
      toggleTodo,
      toggleSubtask,
      deleteTodo,
      clearCompleted,
      undoLastDelete,
      exportBackupJson,
      toast,
      showToast,
      settingsOpen,
      openSettings,
      closeSettings,
      preset,
      phase,
      customDurationMinutes,
      isRunning,
      remainingSeconds,
      totalPhaseSeconds,
      cycleCount,
      focusedTodoId,
      focusedTodo,
      dailyStats,
      totalPomodoroStats,
      focusHistory,
      sessionLog,
      completedSessionPrompt,
      dismissCompletedSessionPrompt,
      startBreakFromPrompt,
      hasActiveTimerProgress,
      startOrPause,
      resetTimer,
      skipPhase,
      selectPhase,
      selectPreset,
      setCustomPhaseDuration,
      logManualFocusMinutes,
      setFocusedTodoId,
    }),
    [
      todos,
      todosLoading,
      stats,
      syncStatus,
      syncNow,
      addTodo,
      updateTodo,
      toggleTodo,
      toggleSubtask,
      deleteTodo,
      clearCompleted,
      undoLastDelete,
      exportBackupJson,
      toast,
      showToast,
      settingsOpen,
      openSettings,
      closeSettings,
      preset,
      phase,
      customDurationMinutes,
      isRunning,
      remainingSeconds,
      totalPhaseSeconds,
      cycleCount,
      focusedTodoId,
      focusedTodo,
      dailyStats,
      totalPomodoroStats,
      focusHistory,
      sessionLog,
      completedSessionPrompt,
      dismissCompletedSessionPrompt,
      startBreakFromPrompt,
      hasActiveTimerProgress,
      startOrPause,
      resetTimer,
      skipPhase,
      selectPhase,
      selectPreset,
      setCustomPhaseDuration,
      logManualFocusMinutes,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}
