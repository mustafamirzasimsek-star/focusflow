/** Short sounds are not queued. An actual timer alert can interrupt a success cue. */
export function createSoundPlaybackGate(now: () => number = Date.now) {
  let revision = 0;
  let active = { priority: -1, until: 0 };
  let allowed = true;

  return {
    request(priority: number, durationMs: number) {
      const start = now();
      if (!allowed || (start < active.until && priority <= active.priority)) return null;
      const id = ++revision;
      const validUntil = start + 650;
      active = { priority, until: validUntil };
      return {
        canPlay() { return allowed && revision === id && now() <= validUntil; },
        played() {
          if (revision === id) active.until = now() + durationMs + 35;
        },
        failed() {
          if (revision === id) active.until = 0;
        },
      };
    },
    invalidate() {
      revision++;
      active.until = 0;
    },
    setEnabled(enabled: boolean) {
      if (allowed === enabled) return;
      allowed = enabled;
      if (!enabled) {
        revision++;
        active.until = 0;
      }
    },
  };
}
