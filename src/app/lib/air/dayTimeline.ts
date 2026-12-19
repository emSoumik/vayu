import type { AirHistoryPoint } from './history';
import { deviceTimeZone, localHour } from './time';

export interface DaySlot {
  hour: number;
  aqi: number | null;
  pm25: number | null;
  state: 'past' | 'now' | 'future';
}

export interface DayTimeline {
  slots: DaySlot[];
  peak: { hour: number; aqi: number } | null;
  low: { hour: number; aqi: number } | null;
  nowAqi: number | null;
  /** Cleanest two consecutive hours (inclusive of the current hour) that both have data. */
  bestWindow: { startHour: number; endHour: number; meanAqi: number } | null;
  summaryKey: 'improving' | 'worsening' | 'steady' | 'unknown';
}

const hourOf = (time: string): number | null => {
  const m = /T(\d{2}):/.exec(time);
  if (!m) return null;
  const h = Number(m[1]);
  return h >= 0 && h <= 23 ? h : null;
};

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * Builds a 24-slot day from hourly points (the place's local day). Hours with no data stay null: nothing is interpolated.
 * `timeZone` is the place's IANA zone, used to find the current hour there; it defaults to the device's.
 */
export function buildDayTimeline(
  points: AirHistoryPoint[],
  now: Date,
  timeZone?: string,
): DayTimeline {
  const nowHour = localHour(now.getTime(), timeZone ?? deviceTimeZone());
  const byHour = new Map<number, AirHistoryPoint>();
  for (const p of points) {
    const h = hourOf(p.time);
    if (h != null) byHour.set(h, p);
  }
  const slots: DaySlot[] = Array.from({ length: 24 }, (_, hour) => {
    const p = byHour.get(hour);
    return {
      hour,
      aqi: p?.usAqi ?? null,
      pm25: p?.pm25 ?? null,
      state: hour < nowHour ? 'past' : hour === nowHour ? 'now' : 'future',
    };
  });

  let peak: DayTimeline['peak'] = null;
  let low: DayTimeline['low'] = null;
  for (const s of slots) {
    if (s.aqi == null) continue;
    if (!peak || s.aqi > peak.aqi) peak = { hour: s.hour, aqi: s.aqi };
    if (!low || s.aqi < low.aqi) low = { hour: s.hour, aqi: s.aqi };
  }

  let bestWindow: DayTimeline['bestWindow'] = null;
  for (let h = nowHour; h < 23; h++) {
    const a = slots[h].aqi;
    const b = slots[h + 1].aqi;
    if (a == null || b == null) continue;
    const m = (a + b) / 2;
    if (!bestWindow || m < bestWindow.meanAqi)
      bestWindow = { startHour: h, endHour: h + 2, meanAqi: m };
  }

  const known = slots
    .filter((s) => s.hour <= nowHour && s.aqi != null)
    .map((s) => s.aqi as number);
  let summaryKey: DayTimeline['summaryKey'] = 'unknown';
  if (known.length >= 6) {
    const diff = mean(known.slice(-3)) - mean(known.slice(-6, -3));
    summaryKey = diff <= -5 ? 'improving' : diff >= 5 ? 'worsening' : 'steady';
  }

  return {
    slots,
    peak,
    low,
    nowAqi: slots[nowHour].aqi,
    bestWindow,
    summaryKey,
  };
}
