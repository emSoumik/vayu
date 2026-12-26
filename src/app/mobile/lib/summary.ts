import type { AirReading } from '../../components/now/airReading';
import { type Hue } from '../pigments';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAYS_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

function dayIndex(date: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!match) return null;
  // Date-only strings are calendar days; build them in UTC so the host time zone never shifts the weekday.
  const d = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  return Number.isNaN(d.getTime()) ? null : d.getUTCDay();
}

/** "2026-11-13" -> "Fri". Returns "" for an unparseable date. */
export function weekdayShort(date: string): string {
  const i = dayIndex(date);
  return i == null ? '' : WEEKDAYS[i];
}

/** "2026-11-13" -> "Friday". Returns "" for an unparseable date. */
export function weekdayLong(date: string): string {
  const i = dayIndex(date);
  return i == null ? '' : WEEKDAYS_LONG[i];
}

/** "Indiranagar, Bengaluru" -> "Indiranagar". */
export function areaName(
  area: string | undefined | null,
  fallback = 'Bengaluru',
): string {
  const first = area?.split(',')[0]?.trim();
  return first || fallback;
}

/** Ratio of a pollutant to its guide value -> traffic-light hue. */
export function pollutantHue(ratio: number): Hue {
  if (ratio < 0.5) return 'green';
  if (ratio < 0.75) return 'yellow';
  if (ratio < 1) return 'orange';
  return 'red';
}

/* ── Provenance ─────────────────────────────────────────────────────── */

export type ProvenanceKind = 'modelled' | 'cached' | 'offline' | 'demo';

/**
 * Chip shown beside an air reading. Demo wins over offline so that a fixture is never mistaken for
 * a real value, and offline wins over cached/modelled so a stale value is never shown as current.
 */
export function provenanceOf(
  reading: Pick<AirReading, 'state' | 'source'>,
): ProvenanceKind {
  if (reading.state === 'demo' || /illustrative|demo/i.test(reading.source))
    return 'demo';
  if (reading.state === 'offline') return 'offline';
  if (reading.state === 'stale') return 'cached';
  return 'modelled';
}

/** Plain mean of finite values; null for an empty list. */
export function mean(values: readonly number[]): number | null {
  return values.length
    ? values.reduce((a, b) => a + b, 0) / values.length
    : null;
}
