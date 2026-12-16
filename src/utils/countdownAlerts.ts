interface Deadline { id: string; title: string; targetMs: number }

/** Tracks only deadlines observed in the future in this foreground session. */
export function createCountdownAlerts() {
  let armed = new Map<string, Deadline>();
  let delivered = new Set<string>();
  const keyOf = ({ id, targetMs }: Deadline) => JSON.stringify([id, targetMs]);
  return {
    sync(events: readonly Deadline[], now: number, reset = false) {
      if (reset) armed.clear();
      const next = new Map<string, Deadline>();
      const retained = new Set<string>();
      for (const event of events) {
        const key = keyOf(event);
        if (delivered.has(key)) retained.add(key);
        else if (event.targetMs > now || armed.has(key)) next.set(key, event);
      }
      armed = next;
      delivered = retained;
    },
    tick(now: number) {
      const due: Deadline[] = [];
      let nextTarget = Infinity;
      for (const [key, event] of armed) {
        if (event.targetMs <= now) {
          armed.delete(key);
          delivered.add(key);
          due.push(event);
        } else nextTarget = Math.min(nextTarget, event.targetMs);
      }
      return { due, nextTarget };
    },
  };
}
