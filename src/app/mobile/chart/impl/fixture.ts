/**
 * DEV-ONLY chart fixture so the layout can be checked without waiting for live data. Parsed from the URL and used only when
 * import.meta.env.DEV is true. ?chartfx=1 (or loading | error | sparse), plus optional:
 *   fxaqi=170   scale every value so the day's worst hour is about this AQI (default: as authored, peak ~118)
 *   fxnow=14    pretend it is 14:30 in the place (default: the real time)
 *   fxtz=Europe/London   put the place in another zone (default Asia/Kolkata)
 * The series goes through the real buildSeriesView, so the view is exactly what the app builds.
 */
import {
  POLLUTANT_GUIDES,
  buildSeriesView,
  type AirSeries,
  type PollutantId,
  type SeriesPoint,
  type SeriesRange,
  type SeriesView,
} from '../../../lib/air/airSeries';
import {
  HOUR_MS,
  isValidTimeZone,
  localDateKey,
  shiftDateKey,
  startOfLocalDay,
} from '../../../lib/air/time';

export type FixtureMode = 'data' | 'loading' | 'error' | 'sparse';

export interface FixtureParams {
  mode: FixtureMode;
  /** Target peak AQI; null = as authored. */
  aqi: number | null;
  /** Local hour 0-23 to treat as "now"; null = real time. */
  nowHour: number | null;
  timeZone: string;
}

export function readFixtureParams(search: string): FixtureParams | null {
  const q = new URLSearchParams(search);
  const raw = q.get('chartfx');
  if (!raw) return null;
  const mode: FixtureMode =
    raw === 'loading' || raw === 'error' || raw === 'sparse' ? raw : 'data';
  const aqi = Number(q.get('fxaqi'));
  const nowHour = q.get('fxnow') == null ? NaN : Number(q.get('fxnow'));
  const tz = q.get('fxtz');
  return {
    mode,
    aqi: Number.isFinite(aqi) && aqi > 0 ? aqi : null,
    nowHour: Number.isFinite(nowHour)
      ? Math.min(23, Math.max(0, Math.round(nowHour)))
      : null,
    timeZone: isValidTimeZone(tz) ? tz : 'Asia/Kolkata',
  };
}

/** Per day (offset from today): [base, morning rush, evening rush, afternoon dip]. Day -2 has a red evening; every afternoon is clean. */
const DAYS: Record<number, [number, number, number, number]> = {
  [-4]: [58, 22, 34, 22],
  [-3]: [62, 26, 40, 24],
  [-2]: [74, 22, 104, 26],
  [-1]: [60, 52, 38, 34],
  [0]: [52, 46, 66, 30],
  [1]: [56, 38, 42, 28],
  [2]: [54, 30, 30, 20],
  [3]: [54, 30, 30, 20],
};

const wrap = (h: number) => ((((h + 12) % 24) + 24) % 24) - 12;
const bump = (h: number, centre: number, width: number) =>
  Math.exp(-((wrap(h - centre) / width) ** 2));

/** US AQI to PM2.5 (the inverse of the breakpoint table), in ug/m3. */
function pm25Of(aqi: number): number {
  const table: [number, number][] = [
    [0, 0],
    [50, 12],
    [100, 35.4],
    [150, 55.4],
    [200, 150.4],
    [300, 250.4],
    [500, 500.4],
  ];
  for (let k = 1; k < table.length; k++) {
    if (aqi <= table[k][0]) {
      const [a0, p0] = table[k - 1];
      const [a1, p1] = table[k];
      return p0 + ((aqi - a0) / (a1 - a0)) * (p1 - p0);
    }
  }
  return 500;
}

const round1 = (v: number) => Math.round(v * 10) / 10;

function pointAt(
  t: number,
  day: number,
  hour: number,
  scale: number,
  holes: Set<number>,
): SeriesPoint {
  const [base, morning, evening, dip] = DAYS[day] ?? DAYS[0];
  const h = hour;
  const wiggle =
    3.2 * Math.sin(h * 1.9 + day * 2.3) + 2 * Math.sin(h * 0.7 + day);
  // The evening rush spills past midnight into the next day's small hours.
  const aqiRaw =
    base +
    morning * bump(h, 8.6, 1.9) +
    evening * bump(h, 21.6, 2.4) -
    dip * bump(h, 14.4, 3.1) +
    wiggle;
  const aqi = Math.max(6, Math.round(aqiRaw * scale));
  const kind: SeriesPoint['kind'] = 'past';
  if (holes.has(t))
    return {
      t,
      aqi: null,
      pm25: null,
      pm10: null,
      no2: null,
      o3: null,
      kind,
      driver: null,
    };
  const pm25 = round1(pm25Of(aqi));
  const pm10 = round1(pm25 * 1.55 + 9 + 4 * Math.sin(h));
  const no2 = round1(
    (14 + aqi * 0.22 + 18 * (bump(h, 8.5, 1.8) + bump(h, 19.5, 2))) *
      Math.min(scale, 1.6),
  );
  const o3 = round1(Math.max(8, 38 + 62 * bump(h, 14.5, 3.2) - aqi * 0.12));
  const values: Record<PollutantId, number> = { pm25, pm10, no2, o3 };
  let driver: SeriesPoint['driver'] = null;
  (Object.keys(values) as PollutantId[]).forEach((id) => {
    const ratio = Math.round((values[id] / POLLUTANT_GUIDES[id]) * 100) / 100;
    if (!driver || ratio > driver.ratio) driver = { id, ratio };
  });
  return { t, aqi, pm25, pm10, no2, o3, kind, driver };
}

/** About six days back to three ahead, hourly, in the fixture zone. */
export function fixtureSeries(p: FixtureParams, nowMs: number): AirSeries {
  const todayKey = localDateKey(nowMs, p.timeZone);
  const first =
    startOfLocalDay(shiftDateKey(todayKey, -4), p.timeZone) ??
    nowMs - 96 * HOUR_MS;
  const last =
    startOfLocalDay(shiftDateKey(todayKey, 3), p.timeZone) ??
    nowMs + 72 * HOUR_MS;
  // authored peak is the evening rush on day -2 (about 190 at scale 1): scale so *today's* worst is near the target
  const scale = p.aqi ? p.aqi / 118 : 1;
  const holes = new Set<number>();
  const day = (d: number, h: number) =>
    startOfLocalDay(shiftDateKey(todayKey, d), p.timeZone)! + h * HOUR_MS;
  holes.add(day(-1, 4));
  holes.add(day(0, 11));
  const points: SeriesPoint[] = [];
  for (let t = first; t < last; t += HOUR_MS) {
    // which local day and hour is this instant?
    const key = localDateKey(t, p.timeZone);
    const dayStart = startOfLocalDay(key, p.timeZone) ?? t;
    const hour = Math.round((t - dayStart) / HOUR_MS);
    const offset = Math.round(
      (dayStart - (startOfLocalDay(todayKey, p.timeZone) ?? dayStart)) /
        (24 * HOUR_MS),
    );
    points.push(pointAt(t, offset, hour, scale, holes));
  }
  return {
    points,
    timeZone: p.timeZone,
    fetchedAt: new Date(nowMs).toISOString(),
    source: 'sample',
  };
}

/** "Now" for the fixture: the real time, or the chosen local hour (at :30) today. */
export function fixtureNow(p: FixtureParams, real = Date.now()): number {
  if (p.nowHour == null) return real;
  const start =
    startOfLocalDay(localDateKey(real, p.timeZone), p.timeZone) ?? real;
  return start + p.nowHour * HOUR_MS + 30 * 60_000;
}

export function fixtureView(
  p: FixtureParams,
  range: SeriesRange,
  real = Date.now(),
): SeriesView {
  const now = fixtureNow(p, real);
  return buildSeriesView(fixtureSeries(p, now), range, new Date(now));
}

/** A view with almost nothing in it (to check the "not enough data" line). */
export function sparseView(view: SeriesView): SeriesView {
  const points = view.points.map((pt, k) =>
    k === view.nowIndex
      ? pt
      : {
          ...pt,
          aqi: null,
          pm25: null,
          pm10: null,
          no2: null,
          o3: null,
          driver: null,
        },
  );
  return {
    ...view,
    points,
    average: null,
    peak: null,
    low: null,
    bestWindow: null,
    runs: [],
  };
}
