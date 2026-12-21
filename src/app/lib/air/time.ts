/**
 * Place-local time helpers. A place can be in any timezone, so every "now", "today" and hour label
 * here is computed from an epoch plus an IANA zone, never from the device's clock zone.
 */

import { localeFor } from '../../i18n/catalog';

export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
/** Used only when a place has no known zone (India is the app's home market). */
export const DEFAULT_TIME_ZONE = 'Asia/Kolkata';

let cachedDeviceZone: string | null = null;

/** The device's own zone, for callers that have no place zone (legacy behaviour). */
export function deviceTimeZone(): string {
  if (cachedDeviceZone) return cachedDeviceZone;
  try {
    cachedDeviceZone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    cachedDeviceZone = 'UTC';
  }
  return cachedDeviceZone;
}

const MAX_PARTS_FORMATTERS = 64;
const partsFormatters = new Map<string, Intl.DateTimeFormat | null>();

function partsFormatter(timeZone: string): Intl.DateTimeFormat | null {
  if (partsFormatters.has(timeZone))
    return partsFormatters.get(timeZone) ?? null;
  let formatter: Intl.DateTimeFormat | null = null;
  try {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    formatter = null;
  }
  if (formatter !== null || partsFormatters.size < MAX_PARTS_FORMATTERS) {
    if (partsFormatters.size >= MAX_PARTS_FORMATTERS) {
      const oldest = partsFormatters.keys().next().value;
      if (oldest !== undefined) partsFormatters.delete(oldest);
    }
    partsFormatters.set(timeZone, formatter);
  }
  return formatter;
}

/** True when the runtime knows this IANA zone. */
export function isValidTimeZone(
  timeZone: string | null | undefined,
): timeZone is string {
  return !!timeZone && partsFormatter(timeZone) != null;
}

export interface ZoneParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/** Wall-clock parts of an epoch in a zone. */
export function zoneParts(epoch: number, timeZone: string): ZoneParts {
  const formatter = partsFormatter(timeZone) ?? partsFormatter('UTC');
  const out: ZoneParts = {
    year: 1970,
    month: 1,
    day: 1,
    hour: 0,
    minute: 0,
    second: 0,
  };
  for (const part of formatter!.formatToParts(new Date(epoch))) {
    if (part.type === 'literal') continue;
    const value = Number(part.value);
    if (part.type in out) out[part.type as keyof ZoneParts] = value;
  }
  if (out.hour === 24) out.hour = 0;
  return out;
}

/** The zone's offset from UTC at an instant, in ms (positive east of Greenwich). */
export function zoneOffsetMs(epoch: number, timeZone: string): number {
  const p = zoneParts(epoch, timeZone);
  const asUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second,
  );
  // Drop sub-second noise: the formatter only has second resolution.
  return asUtc - Math.floor(epoch / 1000) * 1000;
}

const MAX_CONSTANT_OFFSET_SPAN_MS = 60 * DAY_MS;

function digits2(s: string, i: number): number {
  const a = s.charCodeAt(i) - 48;
  const b = s.charCodeAt(i + 1) - 48;
  return a >= 0 && a <= 9 && b >= 0 && b <= 9 ? a * 10 + b : -1;
}

function digits4(s: string, i: number): number {
  const hi = digits2(s, i);
  const lo = digits2(s, i + 2);
  return hi >= 0 && lo >= 0 ? hi * 100 + lo : -1;
}

/** Parses the provider's local wall-clock string ("2026-11-18T09:00"). */
export function parseWallClock(local: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} | null {
  if (
    local.length < 16 ||
    local.charCodeAt(4) !== 45 ||
    local.charCodeAt(7) !== 45 ||
    local.charCodeAt(10) !== 84 ||
    local.charCodeAt(13) !== 58
  ) {
    return null;
  }
  const year = digits4(local, 0);
  const month = digits2(local, 5);
  const day = digits2(local, 8);
  const hour = digits2(local, 11);
  const minute = digits2(local, 14);
  if (
    year < 0 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  )
    return null;
  return { year, month, day, hour, minute };
}

/** Parses a wall-clock string directly into a naive UTC timestamp, or null if malformed. */
export function wallClockToNaiveUtc(local: string): number | null {
  const w = parseWallClock(local);
  return w ? Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute) : null;
}

/**
 * Returns the constant UTC offset (ms) across [startEpoch, endEpoch] when no DST change
 * occurs in that window (spans ≤ 60 days), or null when the offset changes inside the span.
 */
export function constantZoneOffsetMs(
  startEpoch: number,
  endEpoch: number,
  timeZone: string,
): number | null {
  if (!isValidTimeZone(timeZone)) return null;
  if (Math.abs(endEpoch - startEpoch) > MAX_CONSTANT_OFFSET_SPAN_MS)
    return null;
  const startOffset = zoneOffsetMs(startEpoch, timeZone);
  const endOffset = zoneOffsetMs(endEpoch, timeZone);
  return startOffset === endOffset ? startOffset : null;
}

/**
 * Epoch ms of a local wall-clock time using a single fixed UTC offset. Right for one response when no
 * DST change falls inside it; prefer wallClockToEpoch, which asks the zone for the offset at each hour.
 */
export function hourStartEpoch(
  local: string,
  utcOffsetSeconds: number,
): number | null {
  const naive = wallClockToNaiveUtc(local);
  return naive == null ? null : naive - utcOffsetSeconds * 1000;
}

/**
 * Epoch ms of a local wall-clock string in an IANA zone. Handles DST: the offset is read at the
 * resolved instant, not once per response. Falls back to the provider's utc offset, then to the device zone.
 */
export function wallClockToEpoch(
  local: string,
  timeZone: string | null | undefined,
  fallbackOffsetSeconds?: number | null,
): number | null {
  const naive = wallClockToNaiveUtc(local);
  if (naive == null) return null;
  if (!isValidTimeZone(timeZone)) {
    if (
      typeof fallbackOffsetSeconds === 'number' &&
      Number.isFinite(fallbackOffsetSeconds)
    )
      return naive - fallbackOffsetSeconds * 1000;
    const dev = deviceTimeZone();
    if (!isValidTimeZone(dev)) return naive;
    return wallClockToEpoch(local, dev);
  }
  // Guess with the offset at the naive instant, then refine only when the offset shifted across a DST edge.
  const first = naive - zoneOffsetMs(naive, timeZone);
  const second = naive - zoneOffsetMs(first, timeZone);
  if (second === first) return second;
  return naive - zoneOffsetMs(second, timeZone);
}

/**
 * Builds a fast batch resolver for local wall-clock strings spanning a short window.
 * Uses a single constant offset when the window has no DST transition, caches per-day
 * offsets when a transition falls inside the window, and falls back to per-hour resolution
 * only on the transition day itself.
 */
export function createWallClockResolver(
  times: readonly { time: string }[],
  timeZone: string | null | undefined,
  fallbackOffsetSeconds?: number | null,
): (local: string) => number | null {
  const validZone = isValidTimeZone(timeZone) ? timeZone : null;
  if (!validZone) {
    if (
      typeof fallbackOffsetSeconds === 'number' &&
      Number.isFinite(fallbackOffsetSeconds)
    ) {
      const offsetMs = fallbackOffsetSeconds * 1000;
      return (local) => {
        const naive = wallClockToNaiveUtc(local);
        return naive == null ? null : naive - offsetMs;
      };
    }
    return (local) => wallClockToEpoch(local, timeZone, fallbackOffsetSeconds);
  }

  if (times.length > 0) {
    const firstNaive = wallClockToNaiveUtc(times[0].time);
    const lastNaive = wallClockToNaiveUtc(times[times.length - 1].time);
    if (firstNaive != null && lastNaive != null) {
      const fixed = constantZoneOffsetMs(
        Math.min(firstNaive, lastNaive) - 14 * HOUR_MS,
        Math.max(firstNaive, lastNaive) + 14 * HOUR_MS,
        validZone,
      );
      if (fixed != null) {
        return (local) => {
          const naive = wallClockToNaiveUtc(local);
          return naive == null ? null : naive - fixed;
        };
      }
    }
  }

  const dayOffsets = new Map<string, number | null>();
  return (local) => {
    const dayKey = local.slice(0, 10);
    let dayOff = dayOffsets.get(dayKey);
    if (dayOff === undefined) {
      const dayNaive = wallClockToNaiveUtc(`${dayKey}T00:00`);
      dayOff =
        dayNaive == null
          ? null
          : constantZoneOffsetMs(
              dayNaive - 14 * HOUR_MS,
              dayNaive + DAY_MS + 14 * HOUR_MS,
              validZone,
            );
      dayOffsets.set(dayKey, dayOff);
    }
    if (dayOff != null) {
      const naive = wallClockToNaiveUtc(local);
      return naive == null ? null : naive - dayOff;
    }
    return wallClockToEpoch(local, validZone, fallbackOffsetSeconds);
  };
}

/** Start of the local hour containing this instant. Not a multiple of 3 600 000 in half-hour zones. */
export function hourStartOf(epoch: number, timeZone: string): number {
  const p = zoneParts(epoch, timeZone);
  return (
    epoch - (p.minute * 60 + p.second) * 1000 - (((epoch % 1000) + 1000) % 1000)
  );
}

/** Local hour of day, 0-23. */
export function localHour(epoch: number, timeZone: string): number {
  return zoneParts(epoch, timeZone).hour;
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** Local calendar date, YYYY-MM-DD. */
export function localDateKey(epoch: number, timeZone: string): string {
  const p = zoneParts(epoch, timeZone);
  return `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}`;
}

export function isSameLocalDay(
  a: number,
  b: number,
  timeZone: string,
): boolean {
  return localDateKey(a, timeZone) === localDateKey(b, timeZone);
}

/** Moves a YYYY-MM-DD key by whole calendar days (pure calendar arithmetic, no zone involved). */
export function shiftDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return `${pad(next.getUTCFullYear(), 4)}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

/** Epoch of 00:00 local on a date key. Null if the date key is malformed. */
export function startOfLocalDay(
  dateKey: string,
  timeZone: string,
): number | null {
  return wallClockToEpoch(`${dateKey}T00:00`, timeZone);
}

/** The place-local wall-clock string ("YYYY-MM-DDTHH:00") for the hour containing an epoch. */
export function localHourString(epoch: number, timeZone: string): string {
  const p = zoneParts(epoch, timeZone);
  return `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:00`;
}

const MAX_DISPLAY_FORMATTERS = 128;
const displayFormatters = new Map<string, Intl.DateTimeFormat>();

function optionsKey(options: Intl.DateTimeFormatOptions): string {
  return `${options.year ?? ''}|${options.month ?? ''}|${options.day ?? ''}|${options.weekday ?? ''}|${options.hour ?? ''}|${options.minute ?? ''}|${options.second ?? ''}|${options.dayPeriod ?? ''}|${options.timeZoneName ?? ''}|${options.dateStyle ?? ''}|${options.timeStyle ?? ''}|${options.hour12 ?? ''}|${options.hourCycle ?? ''}`;
}

/** Formats an instant in the place's zone, in the app language (en-IN / hi-IN / kn-IN). */
export function formatInZone(
  epoch: number,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
  lang: string = 'en',
): string {
  const locale = localeFor(lang);
  const zone = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
  const key = `${locale}|${zone}|${optionsKey(options)}`;
  let formatter = displayFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone });
    if (displayFormatters.size >= MAX_DISPLAY_FORMATTERS) {
      const oldest = displayFormatters.keys().next().value;
      if (oldest !== undefined) displayFormatters.delete(oldest);
    }
    displayFormatters.set(key, formatter);
  }
  return formatter.format(new Date(epoch));
}
