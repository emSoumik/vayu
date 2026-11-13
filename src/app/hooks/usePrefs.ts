import { useCallback, useSyncExternalStore } from 'react';
import { writeStorage } from '../lib/storage';

export const PREFS_KEY = 'vayu.prefs';
const CHANGE_EVENT = 'vayu:prefs';

export type DistanceUnit = 'metric' | 'imperial';
export type AlertLevel = 100 | 150;

export interface Prefs {
  /** km or miles wherever Vāyu shows a distance. */
  units: DistanceUnit;
  /** Whether the watch companion raises AQI alerts. */
  aqiAlerts: boolean;
  /** Modelled US AQI at or above which an alert is raised. */
  alertLevel: AlertLevel;
}

export const DEFAULT_PREFS: Prefs = {
  units: 'metric',
  aqiAlerts: true,
  alertLevel: 100,
};

export function parsePrefs(raw: string | null): Prefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const value = JSON.parse(raw) as Partial<Prefs> | null;
    return {
      units: value?.units === 'imperial' ? 'imperial' : 'metric',
      aqiAlerts: value?.aqiAlerts !== false,
      alertLevel: value?.alertLevel === 150 ? 150 : 100,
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

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** Preferences kept on this device only, shared live between the phone UI and the watch. */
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
