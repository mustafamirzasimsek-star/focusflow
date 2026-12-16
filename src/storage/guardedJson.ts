/**
 * Local JSON records must never be replaced by an empty value just because a read failed.
 *
 * - Storage that cannot be read blocks writes to that key until a later read succeeds.
 * - Unparseable data is first copied to `<key>.corrupt-backup`; only then may the key be rewritten.
 */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export type GuardedRead = { status: 'ok'; value: unknown } | { status: 'empty' } | { status: 'unreadable' };

export const CORRUPT_BACKUP_SUFFIX = '.corrupt-backup';

export function createGuardedJsonStore(store: KeyValueStore) {
  const blocked = new Set<string>();

  async function read(key: string): Promise<GuardedRead> {
    let raw: string | null;
    try {
      raw = await store.getItem(key);
    } catch {
      blocked.add(key);
      return { status: 'unreadable' };
    }
    if (raw == null || raw === '') {
      blocked.delete(key);
      return { status: 'empty' };
    }
    try {
      const value: unknown = JSON.parse(raw);
      blocked.delete(key);
      return { status: 'ok', value };
    } catch {
      try {
        await store.setItem(key + CORRUPT_BACKUP_SUFFIX, raw);
        blocked.delete(key);
      } catch {
        blocked.add(key);
      }
      return { status: 'empty' };
    }
  }

  async function write(key: string, value: unknown): Promise<boolean> {
    if (blocked.has(key)) return false;
    try {
      await store.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  return { read, write, isBlocked: (key: string) => blocked.has(key) };
}
