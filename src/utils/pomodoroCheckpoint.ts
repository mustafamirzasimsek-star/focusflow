import type { PomodoroTimerSnapshot } from './pomodoroHelpers.ts';

export const NATIVE_POMODORO_KEY = '@butino/native_pomodoro_timer_v1';

/** A restored attempt with the same deadline has the same history ID. */
export function nativePomodoroCompletionId(deadline: number): string {
  return pomodoroCompletionId(deadline, 'native');
}

export function pomodoroCompletionId(deadline: number, platform: 'native' | 'web'): string {
  return `${platform}-pomodoro-${deadline}`;
}

/** Keep device writes ordered and skip unchanged states, never ticks. */
export function createPomodoroCheckpointQueue(write: (raw: string) => Promise<void>) {
  let durable: string | undefined;
  let tail: Promise<unknown> = Promise.resolve();
  return {
    checkpoint<T extends PomodoroTimerSnapshot>(snapshot: T): Promise<void> {
      const raw = JSON.stringify(snapshot);
      const saved = tail.then(async () => {
        if (raw === durable) return;
        await write(raw);
        durable = raw;
      });
      tail = saved.catch(() => undefined);
      return saved;
    },
  };
}
