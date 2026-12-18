type KeyStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;
type BrowserStores = { sessionStorage: KeyStorage; localStorage: KeyStorage };

export const WEB_PKCE_TTL_MS = 60 * 60 * 1000;
const proofSuffix = '-code-verifier';

function isProof(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const proof: unknown = JSON.parse(value);
    return typeof proof === 'string' && /^[A-Za-z0-9._~-]{43,128}(?:\/recovery)?$/.test(proof);
  } catch {
    return false;
  }
}

export function createWebAuthStorage(
  browser: BrowserStores | undefined,
  legacyKey: string,
  documentId: string,
  now: () => number = Date.now,
) {
  // Supabase broadcasts the complete auth session using its storageKey as the
  // channel name. A distinct key per loaded document prevents those broadcasts
  // jumping between tabs, while the mapped sessionStorage key survives reload.
  const storageKey = `${legacyKey}-doc-${documentId}`;
  const tabKey = `butino:web:tab:${legacyKey}`;
  const proofKey = `butino:web:pkce:${legacyKey}`;
  const proofStorageKey = storageKey + proofSuffix;
  const memory = new Map<string, string>();
  let tabAvailable = !!browser;
  let localAvailable = !!browser;

  function eraseLegacyStorage() {
    if (!browser) return;
    try {
      const local = browser.localStorage;
      local.removeItem(legacyKey);
      local.removeItem(legacyKey + '-user');
      local.removeItem(legacyKey + proofSuffix);
      local.removeItem(legacyKey + '-flows-code-verifier');
      for (let index = local.length - 1; index >= 0; index--) {
        const key = local.key(index);
        if (key?.startsWith(legacyKey + '-flow-') &&
          /^[A-Za-z0-9_-]{8,64}-code-verifier$/.test(key.slice(legacyKey.length + 6))) {
          local.removeItem(key);
        }
      }
    } catch {
      localAvailable = false;
    }
  }

  function readSharedProof() {
    if (browser && localAvailable) {
      try {
        const raw = browser.localStorage.getItem(proofKey);
        if (!raw) return null;
        try {
          const saved = JSON.parse(raw);
          const ttl = saved?.expiresAt - now();
          if (Number.isSafeInteger(ttl) && ttl > 0 && ttl <= WEB_PKCE_TTL_MS && isProof(saved?.value)) return saved.value;
        } catch {
          // Unreadable or invalid records are discarded.
        }
        browser.localStorage.removeItem(proofKey);
        return null;
      } catch {
        localAvailable = false;
      }
    }
    const fallback = memory.get(proofStorageKey);
    if (!fallback) return null;
    const { expiresAt, value } = JSON.parse(fallback);
    if (expiresAt > now()) return value as string;
    memory.delete(proofStorageKey);
    return null;
  }

  eraseLegacyStorage();
  readSharedProof(); // Prune expired proof when the app opens, not on a timer.

  return {
    storageKey,
    storage: {
      getItem(key: string): string | null {
        if (key === proofStorageKey) return readSharedProof();
        if (key === storageKey && browser && tabAvailable) {
          try { return browser.sessionStorage.getItem(tabKey); } catch { tabAvailable = false; }
        }
        return memory.get(key) ?? null;
      },
      setItem(key: string, value: string) {
        if (key === proofStorageKey) {
          // Only this one validated PKCE verifier is shared (not the access/
          // refresh token or user data). Email links often open in another tab.
          if (!isProof(value)) return;
          const record = JSON.stringify({ expiresAt: now() + WEB_PKCE_TTL_MS, value });
          memory.set(key, record);
          if (browser && localAvailable) {
            try { browser.localStorage.setItem(proofKey, record); } catch { localAvailable = false; }
          }
          return;
        }
        if (key === storageKey && browser && tabAvailable) {
          try { browser.sessionStorage.setItem(tabKey, value); } catch { tabAvailable = false; }
        }
        memory.set(key, value);
      },
      removeItem(key: string) {
        memory.delete(key);
        if (key === proofStorageKey && browser && localAvailable) {
          try { browser.localStorage.removeItem(proofKey); } catch { localAvailable = false; }
        }
        if (key === storageKey && browser && tabAvailable) {
          try { browser.sessionStorage.removeItem(tabKey); } catch { tabAvailable = false; }
        }
      },
    },
  };
}
