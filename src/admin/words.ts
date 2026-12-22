/** What the panel says, worked out from the state. Kept apart from the screens so it can be tested. */
import {
  isOpenHouse,
  type AdminState,
  type ControlSettings,
  type UsageMetric,
} from '../shared/control';

export interface Headline {
  tone: 'good' | 'watch' | 'off';
  title: string;
  body: string;
}

export const clock = (iso: string | number): string =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export function when(iso: string, now: number): string {
  const minutes = Math.round((now - Date.parse(iso)) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} h ago`;
  return new Date(iso).toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
  });
}

/** Daily counts start again at midnight UTC, which is 5:30 am in India. */
export function nextReset(now: number): number {
  const day = new Date(now);
  return Date.UTC(
    day.getUTCFullYear(),
    day.getUTCMonth(),
    day.getUTCDate() + 1,
  );
}

export const today = (state: AdminState, metric: UsageMetric): number =>
  state.usage[0]?.counts[metric] ?? 0;

/** The one line that answers "is it all right?". The most serious thing wins. */
export function headline(state: AdminState): Headline {
  const { settings } = state;
  if (!settings.routes.enabled)
    return {
      tone: 'off',
      title: 'Routes are switched off',
      body: 'People see a short note instead of routes. Air readings still work.',
    };
  if (!state.routes.hasKey)
    return {
      tone: 'watch',
      title: 'Routes are on the backup',
      body: 'The OpenRouteService key is missing, so every trip uses the backup router.',
    };
  if (today(state, 'ors') >= settings.routes.dailyCap)
    return {
      tone: 'watch',
      title: 'Routes are on the backup',
      body: `Today's main router calls are used up. They start again at ${clock(nextReset(Date.parse(state.now)))}.`,
    };
  if (today(state, 'busy') > 0)
    return {
      tone: 'watch',
      title: 'Some trips went unanswered',
      body: `${today(state, 'busy')} today, when both routers were unavailable.`,
    };
  if (state.stations.hasKey && state.stations.lastError)
    return {
      tone: 'watch',
      title: 'Station readings need a look',
      body: `${state.stations.lastError} Today shows the estimate meanwhile.`,
    };
  return {
    tone: 'good',
    title: 'All clear',
    body: 'No limit reached and no trip refused by both routers today.',
  };
}

export function openHouseLine(settings: ControlSettings, now: number): string {
  if (!isOpenHouse(settings, now))
    return 'Lifts the per-person limits while you show Vayu, so a room sharing one Wi-Fi is not held back.';
  return settings.openHouse === 'on'
    ? 'On until you turn it off. Per-person limits are lifted.'
    : `On until ${clock(settings.openHouse ?? now)}. Per-person limits are lifted.`;
}
