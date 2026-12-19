export const STORAGE_KEYS = {
  language: 'vayu.language',
  onboardingComplete: 'vayu.onboardingComplete',
} as const;

export function readStorage<T>(
  key: string,
  fallback: T,
  parse?: (value: string) => T,
): T {
  if (typeof window === 'undefined') return fallback;

  try {
    const rawValue = window.localStorage.getItem(key);
    if (rawValue == null) return fallback;
    return parse ? parse(rawValue) : (JSON.parse(rawValue) as T);
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(
      key,
      typeof value === 'string' ? value : JSON.stringify(value),
    );
    return true;
  } catch {
    return false;
  }
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const MAX_CACHE_ENTRIES = 32;

/**
 * In-memory parsed JSON cache validated against the raw storage string so repeated
 * reads on mount skip synchronous `JSON.parse` while still reflecting external writes.
 */
export function createParsedStorageCache<T>(maxEntries = MAX_CACHE_ENTRIES) {
  const entries = new Map<string, { raw: string; value: T }>();
  const setEntry = (key: string, entry: { raw: string; value: T }) => {
    if (entries.has(key)) entries.delete(key);
    else if (entries.size >= maxEntries) {
      const oldest = entries.keys().next().value;
      if (oldest !== undefined) entries.delete(oldest);
    }
    entries.set(key, entry);
  };
  return {
    read(
      key: string,
      storage: StorageLike | null,
      useCache: boolean,
      parse: (raw: string) => T | null,
    ): T | null {
      if (!storage) return null;
      try {
        const raw = storage.getItem(key);
        if (!raw) return null;
        if (useCache) {
          const hit = entries.get(key);
          if (hit && hit.raw === raw) return hit.value;
        }
        const value = parse(raw);
        if (useCache && value !== null) setEntry(key, { raw, value });
        return value;
      } catch {
        return null;
      }
    },
    write(
      key: string,
      value: T,
      storage: StorageLike | null,
      useCache: boolean,
    ): void {
      try {
        const raw = JSON.stringify(value);
        storage?.setItem(key, raw);
        if (useCache) setEntry(key, { raw, value });
      } catch {
        // Quota or private-mode failures must not discard a valid result.
      }
    },
    clear(): void {
      entries.clear();
    },
  };
}
