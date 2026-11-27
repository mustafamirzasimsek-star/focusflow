import { supabase } from '@/lib/supabase';
import type { CategoryId, PomodoroDailyStats, PriorityLevel, TodoItem } from '@/types/todo';
import { getLocalDateKey } from '@/utils/pomodoroHelpers';
import { ensureUuid } from '@/utils/uuid';

interface CloudTodoRow {
  id: string;
  user_id: string;
  title: string;
  note: string | null;
  category: CategoryId;
  priority: PriorityLevel;
  completed: boolean;
  pomodoro_count: number;
  created_at: string;
  completed_at: string | null;
  updated_at: string;
}

function rowToTodoItem(row: CloudTodoRow): TodoItem {
  return {
    id: row.id,
    title: row.title,
    note: row.note ?? undefined,
    category: row.category,
    priority: row.priority,
    completed: row.completed,
    pomodoroCount: row.pomodoro_count ?? 0,
    createdAt: new Date(row.created_at).getTime(),
    completedAt: row.completed_at ? new Date(row.completed_at).getTime() : undefined,
  };
}

function todoItemToRow(userId: string, item: TodoItem): CloudTodoRow {
  return {
    id: ensureUuid(item.id),
    user_id: userId,
    title: item.title,
    note: item.note ?? null,
    category: item.category,
    priority: item.priority,
    completed: item.completed,
    pomodoro_count: item.pomodoroCount ?? 0,
    created_at: new Date(item.createdAt).toISOString(),
    completed_at: item.completedAt ? new Date(item.completedAt).toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchCloudTodos(userId: string): Promise<TodoItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('todos')
    .select('id, user_id, title, note, category, priority, completed, pomodoro_count, created_at, completed_at, updated_at')
    .eq('user_id', userId);

  if (error || !data) {
    throw new Error(error?.message ?? 'Görevler buluttan alınamadı');
  }

  return (data as CloudTodoRow[]).map(rowToTodoItem);
}

export async function upsertCloudTodos(userId: string, items: TodoItem[]): Promise<void> {
  if (!supabase || items.length === 0) return;
  const rows = items.map((item) => todoItemToRow(userId, item));
  const { error } = await supabase.from('todos').upsert(rows, { onConflict: 'id' });
  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteCloudTodo(userId: string, id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('todos')
    .delete()
    .eq('user_id', userId)
    .eq('id', ensureUuid(id));
  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteCompletedCloudTodos(userId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('todos')
    .delete()
    .eq('user_id', userId)
    .eq('completed', true);
  if (error) {
    throw new Error(error.message);
  }
}

export interface CloudPomodoroSummary {
  todayStats: PomodoroDailyStats;
  totalSessions: number;
  totalMinutes: number;
}

export async function fetchCloudPomodoroSummary(userId: string): Promise<CloudPomodoroSummary> {
  const todayKey = getLocalDateKey();
  if (!supabase) {
    return {
      todayStats: { dateKey: todayKey, completedSessions: 0, totalFocusMinutes: 0 },
      totalSessions: 0,
      totalMinutes: 0,
    };
  }
  const { data, error } = await supabase
    .from('pomodoro_sessions')
    .select('duration_minutes, date_key')
    .eq('user_id', userId);

  if (error || !data) {
    throw new Error(error?.message ?? 'Odak geçmişi alınamadı');
  }

  let todaySessions = 0;
  let todayMinutes = 0;
  let totalSessions = 0;
  let totalMinutes = 0;

  for (const row of data as { duration_minutes: number; date_key: string }[]) {
    totalSessions += 1;
    totalMinutes += row.duration_minutes;
    if (row.date_key === todayKey) {
      todaySessions += 1;
      todayMinutes += row.duration_minutes;
    }
  }

  return {
    todayStats: {
      dateKey: todayKey,
      completedSessions: todaySessions,
      totalFocusMinutes: todayMinutes,
    },
    totalSessions,
    totalMinutes,
  };
}

export async function insertCloudPomodoroSession(
  userId: string,
  payload: {
    todoId: string | null;
    durationMinutes: number;
    presetId: string;
    dateKey: string;
  }
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('pomodoro_sessions').insert({
    user_id: userId,
    todo_id: payload.todoId ? ensureUuid(payload.todoId) : null,
    duration_minutes: payload.durationMinutes,
    preset_id: payload.presetId,
    date_key: payload.dateKey,
  });

  if (error) {
    throw new Error(error.message);
  }
}
