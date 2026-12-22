/**
 * Older builds put a version number in some saved keys (`vayu.v<n>.name`, sometimes ending in `.v<n>`). Moves each one to its
 * plain name once, so nobody repeats onboarding or loses a hint or their last routes. A plain key that already exists wins.
 */
const NUMBERED = /^vayu\.v\d+\.(.+?)(?:\.v\d+)?$/;

export function migrateStorageKeys(): void {
  try {
    const store = window.localStorage;
    const keys = Array.from({ length: store.length }, (_, i) => store.key(i));
    for (const key of keys) {
      if (key === null) continue;
      const name = NUMBERED.exec(key)?.[1];
      if (!name) continue;
      const plain = `vayu.${name}`;
      if (store.getItem(plain) === null)
        store.setItem(plain, store.getItem(key) ?? '');
      store.removeItem(key);
    }
  } catch {
    /* private mode or full storage: the app starts from its defaults */
  }
}
