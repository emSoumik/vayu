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
