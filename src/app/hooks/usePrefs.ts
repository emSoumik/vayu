import { useCallback, useSyncExternalStore } from 'react';
import { writeStorage } from '../lib/storage';

export const PREFS_KEY = 'vayu.prefs';
const CHANGE_EVENT = 'vayu:prefs';

export type DistanceUnit = 'metric' | 'imperial';
export type AlertLevel = 100 | 150;
/** The look of the sky behind the home screen. Chosen in You, saved on this device. */
export type HomeTheme = 'calm' | 'bloom' | 'horizon';
export const HOME_THEMES: readonly HomeTheme[] = ['horizon', 'calm', 'bloom'];
export const DEFAULT_HOME_THEME: HomeTheme = 'horizon';

export interface Prefs {
  /** km or miles wherever Vayu shows a distance. */
  units: DistanceUnit;
  /** Whether AQI alerts are on. */
  aqiAlerts: boolean;
  /** Modelled US AQI at or above which an alert is raised. */
  alertLevel: AlertLevel;
  /** Show illustrative sample data instead of live readings (demos, offline). */
  sampleData: boolean;
  /** Sky style behind the home screen (horizon by default). */
  homeTheme: HomeTheme;
}

export const DEFAULT_PREFS: Prefs = {
  units: 'metric',
  aqiAlerts: true,
  alertLevel: 100,
  sampleData: false,
  homeTheme: DEFAULT_HOME_THEME,
};

export function parsePrefs(raw: string | null): Prefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const value = JSON.parse(raw) as Partial<Prefs> | null;
    return {
      units: value?.units === 'imperial' ? 'imperial' : 'metric',
      aqiAlerts: value?.aqiAlerts !== false,
      alertLevel: value?.alertLevel === 150 ? 150 : 100,
      sampleData: value?.sampleData === true,
      homeTheme:
        HOME_THEMES.find((t) => t === value?.homeTheme) ?? DEFAULT_HOME_THEME,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

const KM_PER_MILE = 1.609344;

export function formatDistance(
  km: number,
  units: DistanceUnit,
): { value: string; unit: string } {
  if (units === 'imperial')
    return { value: (km / KM_PER_MILE).toFixed(1), unit: 'mi' };
  return { value: km.toFixed(1), unit: 'km' };
}

let lastRaw: string | null | undefined;
let lastPrefs: Prefs = DEFAULT_PREFS;

function getSnapshot(): Prefs {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PREFS_KEY);
  } catch {
    raw = null;
  }
  if (raw !== lastRaw) {
    lastRaw = raw;
    lastPrefs = parsePrefs(raw);
  }
  return lastPrefs;
}

const listeners = new Set<() => void>();
let bound = false;
const notifyAll = () => listeners.forEach((fn) => fn());

function subscribe(onChange: () => void) {
  if (!bound && typeof window !== 'undefined') {
    bound = true;
    window.addEventListener(CHANGE_EVENT, notifyAll);
    window.addEventListener('storage', notifyAll);
  }
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
    if (bound && listeners.size === 0 && typeof window !== 'undefined') {
      bound = false;
      window.removeEventListener(CHANGE_EVENT, notifyAll);
      window.removeEventListener('storage', notifyAll);
    }
  };
}

/** Preferences kept on this device only, shared live across the app. */
export function usePrefs() {
  const prefs = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => DEFAULT_PREFS,
  );
  const update = useCallback((patch: Partial<Prefs>) => {
    writeStorage(PREFS_KEY, { ...getSnapshot(), ...patch });
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  return { prefs, update };
}
