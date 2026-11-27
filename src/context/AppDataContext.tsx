import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import type { ToastState } from '@/components/ui/SaveToast';
import { useAuth } from '@/context/AuthContext';
import {
  deleteCloudTodo,
  deleteCompletedCloudTodos,
  fetchCloudPomodoroSummary,
  fetchCloudTodos,
  insertCloudPomodoroSession,
  upsertCloudTodos,
} from '@/storage/cloudSync';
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
} from '@/types/todo';
import {
  triggerImpactHaptic,
  triggerSelectHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import {
  computeRemainingSeconds,
  getLocalDateKey,
  getNextPomodoroPhase,
  getPhaseDurationSeconds,
} from '@/utils/pomodoroHelpers';
import { playSoundEffect } from '@/utils/soundEffects';
import { mergeLocalAndRemoteTodos } from '@/utils/syncHelpers';
import { computeMemoryStats, type MemoryStats } from '@/utils/todoHelpers';
import { ensureUuid, generateUuid } from '@/utils/uuid';

interface TaskPayload {
  title: string;
  note?: string;
  category: CategoryId;
  priority: PriorityLevel;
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
  deleteTodo: (id: string) => void;
  clearCompleted: () => void;
  undoLastDelete: () => void;

  // Toast & Settings modal
  toast: ToastState | null;
  showToast: (message: string, canUndo?: boolean) => void;
  settingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;

  // Pomodoro state
  preset: PomodoroPreset;
  phase: PomodoroPhase;
  isRunning: boolean;
  remainingSeconds: number;
  totalPhaseSeconds: number;
  cycleCount: number;
  focusedTodoId: string | null;
  focusedTodo: TodoItem | null;
  dailyStats: PomodoroDailyStats;
  totalPomodoroStats: TotalPomodoroStats;
  hasActiveTimerProgress: boolean;
  startOrPause: () => void;
  resetTimer: () => void;
  skipPhase: () => void;
  selectPhase: (phase: PomodoroPhase) => void;
  selectPreset: (preset: PomodoroPreset) => void;
  setFocusedTodoId: (id: string | null) => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useAppTheme();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  // --- Todo state ---
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [todosLoading, setTodosLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const undoSnapshotRef = useRef<TodoItem[] | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- Pomodoro state ---
  const [preset, setPreset] = useState<PomodoroPreset>(POMODORO_PRESETS[0]);
  const [phase, setPhase] = useState<PomodoroPhase>('odak');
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

  const endTimestampRef = useRef<number | null>(null);

  const latestRef = useRef({
    phase,
    preset,
    cycleCount,
    focusedTodoId,
    userId,
    hapticsEnabled: settings.hapticsEnabled,
    soundEnabled: settings.soundEnabled,
  });

  useEffect(() => {
    latestRef.current = {
      phase,
      preset,
      cycleCount,
      focusedTodoId,
      userId,
      hapticsEnabled: settings.hapticsEnabled,
      soundEnabled: settings.soundEnabled,
    };
  }, [
    phase,
    preset,
    cycleCount,
    focusedTodoId,
    userId,
    settings.hapticsEnabled,
    settings.soundEnabled,
  ]);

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
    Promise.all([loadTodos(), loadPomodoroStats()]).then(([loadedTodos, loadedStats]) => {
      if (!active) return;
      setTodos(loadedTodos);
      setDailyStats(loadedStats);
      setTotalPomodoroStats({
        totalSessions: loadedStats.completedSessions,
        totalMinutes: loadedStats.totalFocusMinutes,
      });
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
        completed: false,
        createdAt: Date.now(),
        pomodoroCount: 0,
      };
      commitTodos((prev) => [newTodo, ...prev]);
      if (userId) {
        runCloudTask(() => upsertCloudTodos(userId, [newTodo]));
      }
      showToast('BELLEK KARTINA KAYDEDİLDİ');
    },
    [settings.hapticsEnabled, settings.soundEnabled, commitTodos, userId, runCloudTask, showToast]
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
            title: payload.title,
            note: payload.note,
            category: payload.category,
            priority: payload.priority,
          };
          return updatedItem;
        })
      );
      if (userId && updatedItem) {
        const target = updatedItem;
        runCloudTask(() => upsertCloudTodos(userId, [target]));
      }
      showToast('KAYIT GÜNCELLENDİ');
    },
    [settings.hapticsEnabled, settings.soundEnabled, commitTodos, userId, runCloudTask, showToast]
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
        showToast('GÖREV TAMAMLANDI');
      }
    },
    [todos, settings.hapticsEnabled, settings.soundEnabled, commitTodos, userId, runCloudTask, showToast]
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
      showToast('GÖREV SİLİNDİ', true);
    },
    [settings.hapticsEnabled, settings.soundEnabled, userId, runCloudTask, showToast]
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
    showToast('BİTEN GÖREVLER TEMİZLENDİ', true);
  }, [settings.hapticsEnabled, settings.soundEnabled, userId, runCloudTask, showToast]);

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
        phase: curPhase,
        preset: curPreset,
        cycleCount: curCycle,
        focusedTodoId: curFocusedId,
        userId: curUserId,
        hapticsEnabled,
        soundEnabled,
      } = latestRef.current;

      endTimestampRef.current = null;
      setIsRunning(false);

      if (awardProgress) {
        void triggerSuccessHaptic(hapticsEnabled);
        void playSoundEffect('pomodoroDone', soundEnabled);

        if (curPhase === 'odak') {
          const todayKey = getLocalDateKey();
          setDailyStats((prev) => {
            const base =
              prev.dateKey === todayKey
                ? prev
                : { dateKey: todayKey, completedSessions: 0, totalFocusMinutes: 0 };
            const nextStats: PomodoroDailyStats = {
              dateKey: todayKey,
              completedSessions: base.completedSessions + 1,
              totalFocusMinutes: base.totalFocusMinutes + curPreset.focusMinutes,
            };
            void savePomodoroStats(nextStats);
            return nextStats;
          });

          setTotalPomodoroStats((prev) => ({
            totalSessions: prev.totalSessions + 1,
            totalMinutes: prev.totalMinutes + curPreset.focusMinutes,
          }));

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
                durationMinutes: curPreset.focusMinutes,
                presetId: curPreset.id,
                dateKey: todayKey,
              });
            });
          }
        }
      } else {
        void triggerSelectHaptic(hapticsEnabled);
        void playSoundEffect('click', soundEnabled);
      }

      const { nextPhase, nextCycleCount } = getNextPomodoroPhase(curPhase, curCycle);
      setPhase(nextPhase);
      setCycleCount(nextCycleCount);
      setRemainingSeconds(getPhaseDurationSeconds(nextPhase, curPreset));

      if (awardProgress) {
        showToast(
          curPhase === 'odak'
            ? nextPhase === 'uzun_mola'
              ? '4 OTURUM TAMAM! UZUN MOLA HAZIR'
              : 'ODAK TAMAMLANDI! MOLA HAZIR'
            : 'MOLA BİTTİ! YENİ ODAK HAZIR'
        );
      }
    },
    [commitTodos, runCloudTask, showToast]
  );

  useEffect(() => {
    if (!isRunning) return;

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
  }, [isRunning, completeCurrentPhase]);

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
        remainingSeconds > 0 ? remainingSeconds : getPhaseDurationSeconds(phase, preset);
      endTimestampRef.current = Date.now() + safeRemaining * 1000;
      setRemainingSeconds(safeRemaining);
      setIsRunning(true);
    }
  }, [isRunning, remainingSeconds, phase, preset, settings.hapticsEnabled, settings.soundEnabled]);

  const resetTimer = useCallback(() => {
    void triggerImpactHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    endTimestampRef.current = null;
    setIsRunning(false);
    setRemainingSeconds(getPhaseDurationSeconds(phase, preset));
  }, [phase, preset, settings.hapticsEnabled, settings.soundEnabled]);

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
      setRemainingSeconds(getPhaseDurationSeconds(nextPhase, preset));
    },
    [preset, settings.hapticsEnabled, settings.soundEnabled]
  );

  const selectPreset = useCallback(
    (nextPreset: PomodoroPreset) => {
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      endTimestampRef.current = null;
      setIsRunning(false);
      setPreset(nextPreset);
      setRemainingSeconds(getPhaseDurationSeconds(phase, nextPreset));
    },
    [phase, settings.hapticsEnabled, settings.soundEnabled]
  );

  const stats = useMemo(() => computeMemoryStats(todos), [todos]);
  const totalPhaseSeconds = useMemo(() => getPhaseDurationSeconds(phase, preset), [phase, preset]);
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
      deleteTodo,
      clearCompleted,
      undoLastDelete,
      toast,
      showToast,
      settingsOpen,
      openSettings,
      closeSettings,
      preset,
      phase,
      isRunning,
      remainingSeconds,
      totalPhaseSeconds,
      cycleCount,
      focusedTodoId,
      focusedTodo,
      dailyStats,
      totalPomodoroStats,
      hasActiveTimerProgress,
      startOrPause,
      resetTimer,
      skipPhase,
      selectPhase,
      selectPreset,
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
      deleteTodo,
      clearCompleted,
      undoLastDelete,
      toast,
      showToast,
      settingsOpen,
      openSettings,
      closeSettings,
      preset,
      phase,
      isRunning,
      remainingSeconds,
      totalPhaseSeconds,
      cycleCount,
      focusedTodoId,
      focusedTodo,
      dailyStats,
      totalPomodoroStats,
      hasActiveTimerProgress,
      startOrPause,
      resetTimer,
      skipPhase,
      selectPhase,
      selectPreset,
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
