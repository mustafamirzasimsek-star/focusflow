/** The painted seconds are not part of the task/history store. */
export function createPomodoroDisplayClock(initialSeconds: number) {
  let seconds = initialSeconds;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => seconds,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    publish(nextSeconds: number) {
      if (nextSeconds === seconds) return;
      seconds = nextSeconds;
      for (const listener of listeners) listener();
    },
  };
}
