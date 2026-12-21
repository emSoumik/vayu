import type { AirHistory } from './history';
import {
  HOUR_MS,
  createWallClockResolver,
  deviceTimeZone,
  hourStartOf,
  isValidTimeZone,
  localDateKey,
  shiftDateKey,
  startOfLocalDay,
} from './time';

/** Hourly AQI series for the Today chart: past days, now, and the model forecast. TYPES ARE THE CONTRACT: DATA worker implements, CHART and bottom variants consume. Additive changes only. */

export type PollutantId = 'pm25' | 'pm10' | 'no2' | 'o3';
export type BandIndex = 0 | 1 | 2 | 3 | 4 | 5;

export interface SeriesPoint {
  /** Epoch ms of the start of the hour. Always compare and format with epoch + the place's timezone, never the device's. */
  t: number;
  aqi: number | null;
  /** µg/m³ */
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  o3: number | null;
  kind: 'past' | 'now' | 'forecast';
  /** The pollutant furthest above its guide value at this hour (the "why" behind the number). Null when there is no pollutant data. */
  driver: { id: PollutantId; ratio: number } | null;
}

export interface SeriesStat {
  t: number;
  aqi: number;
}

export type SeriesRange = 'day' | '3d';

export interface SeriesView {
  range: SeriesRange;
  /** IANA zone of the place (e.g. "Asia/Kolkata"). Format every time with this zone. */
  timeZone: string;
  /** Hourly, oldest to newest, no time gaps (hours without data keep aqi null). day: the place's local calendar day. 3d: 72 h before now through the end of tomorrow. */
  points: SeriesPoint[];
  nowIndex: number;
  average: number | null;
  peak: SeriesStat | null;
  low: SeriesStat | null;
  /** Cleanest 2 h upcoming window (from now on). from/to are epoch ms. */
  bestWindow: { from: number; to: number; meanAqi: number } | null;
  /** Contiguous runs of one AQI band (for the colour ribbon). from/to epoch ms. */
  runs: { from: number; to: number; band: BandIndex }[];
  trend: 'improving' | 'worsening' | 'steady' | 'unknown';
}

export interface AirSeries {
  /** Everything loaded: about 6 days back to at least 2 days ahead. */
  points: SeriesPoint[];
  timeZone: string;
  /** ISO time the data was fetched (or cached at). */
  fetchedAt: string;
  source: 'live' | 'cached' | 'sample';
}

export type AirSeriesState =
  | { status: 'loading' }
  | { status: 'available'; series: AirSeries }
  | { status: 'error'; message: string };

/** Reference concentrations (µg/m³) used to pick the pollutant behind an hour's number. Same guides as the pollutant cards. */
export const POLLUTANT_GUIDES: Record<PollutantId, number> = {
  pm25: 60,
  pm10: 100,
  no2: 80,
  o3: 100,
};

const POLLUTANT_IDS: PollutantId[] = ['pm25', 'pm10', 'no2', 'o3'];

/** US AQI band index: 0 good, 1 moderate, 2 sensitive, 3 unhealthy, 4 very unhealthy, 5 hazardous. */
export function bandForAqi(aqi: number): BandIndex {
  if (aqi <= 50) return 0;
  if (aqi <= 100) return 1;
  if (aqi <= 150) return 2;
  if (aqi <= 200) return 3;
  if (aqi <= 300) return 4;
  return 5;
}

function driverOf(p: Pick<SeriesPoint, PollutantId>): SeriesPoint['driver'] {
  let best: SeriesPoint['driver'] = null;
  for (const id of POLLUTANT_IDS) {
    const value = p[id];
    if (value == null) continue;
    const ratio = Math.round((value / POLLUTANT_GUIDES[id]) * 100) / 100;
    if (!best || ratio > best.ratio) best = { id, ratio };
  }
  return best;
}

const kindOf = (t: number, nowHourStart: number): SeriesPoint['kind'] =>
  t < nowHourStart ? 'past' : t === nowHourStart ? 'now' : 'forecast';

const emptyPoint = (t: number, nowHourStart: number): SeriesPoint => ({
  t,
  aqi: null,
  pm25: null,
  pm10: null,
  no2: null,
  o3: null,
  kind: kindOf(t, nowHourStart),
  driver: null,
});

const seriesMemo = new WeakMap<
  AirHistory,
  { nowHourStart: number; series: AirSeries }
>();

/**
 * Turns a loaded history into an hourly epoch series in the place's zone. Each local wall-clock hour is resolved
 * with the zone's own offset at that hour, so DST days and half-hour zones (India) line up.
 */
export function buildAirSeries(
  history: AirHistory,
  now: Date = new Date(),
): AirSeries {
  const timeZone = isValidTimeZone(history.timeZone)
    ? history.timeZone
    : deviceTimeZone();
  const nowHourStart = hourStartOf(now.getTime(), timeZone);
  const memo = seriesMemo.get(history);
  if (memo && memo.nowHourStart === nowHourStart) return memo.series;

  const hourly = history.hourly;
  const resolveTime = createWallClockResolver(
    hourly,
    history.timeZone,
    history.utcOffsetSeconds,
  );
  const points: SeriesPoint[] = [];

  let previous = -Infinity;
  for (let i = 0; i < hourly.length; i += 1) {
    const h = hourly[i];
    let t = resolveTime(h.time);
    if (t == null) continue;
    // The repeated hour on a fall-back night arrives as a second identical wall-clock string.
    if (t <= previous) t = previous + HOUR_MS;
    previous = t;
    const values = {
      pm25: h.pm25 ?? null,
      pm10: h.pm10 ?? null,
      no2: h.no2 ?? null,
      o3: h.o3 ?? null,
    };
    points.push({
      t,
      aqi: h.usAqi ?? null,
      ...values,
      kind: kindOf(t, nowHourStart),
      driver: driverOf(values),
    });
  }
  const series: AirSeries = {
    points,
    timeZone,
    fetchedAt: history.fetchedAt,
    source: history.source,
  };
  seriesMemo.set(history, { nowHourStart, series });
  return series;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Rising or falling over the last three known hours versus the three before. Needs six recent, near-continuous hours. */
function trendOf(series: AirSeries, nowHourStart: number): SeriesView['trend'] {
  const known = series.points.filter(
    (p) => p.t <= nowHourStart && p.aqi != null,
  );
  const last = known.slice(-6);
  if (last.length < 6) return 'unknown';
  if (nowHourStart - last[5].t > 3 * HOUR_MS) return 'unknown';
  if (last[5].t - last[0].t > 8 * HOUR_MS) return 'unknown';
  const diff =
    mean(last.slice(3).map((p) => p.aqi as number)) -
    mean(last.slice(0, 3).map((p) => p.aqi as number));
  return diff <= -5 ? 'improving' : diff >= 5 ? 'worsening' : 'steady';
}

/**
 * Cuts the series to a chart window in the place's zone. day: 00:00 to 24:00 local today (24 hours; 23 or 25 on a
 * daylight-saving change). 3d: 72 hours before the current hour through the end of tomorrow.
 * Hours with no data keep aqi null; nothing is interpolated.
 */
export function buildSeriesView(
  series: AirSeries,
  range: SeriesRange,
  now: Date,
): SeriesView {
  const timeZone = series.timeZone;
  const nowMs = now.getTime();
  const nowHourStart = hourStartOf(nowMs, timeZone);
  const todayKey = localDateKey(nowMs, timeZone);
  const start =
    range === 'day'
      ? startOfLocalDay(todayKey, timeZone)
      : nowHourStart - 72 * HOUR_MS;
  const end = startOfLocalDay(
    shiftDateKey(todayKey, range === 'day' ? 1 : 2),
    timeZone,
  );

  const byT = new Map<number, SeriesPoint>();
  for (let i = 0; i < series.points.length; i += 1) {
    const p = series.points[i];
    byT.set(p.t, p);
  }
  const points: SeriesPoint[] = [];
  if (start != null && end != null) {
    for (let t = start; t < end; t += HOUR_MS) {
      const p = byT.get(t);
      const k = kindOf(t, nowHourStart);
      points.push(
        p
          ? p.kind === k
            ? p
            : { ...p, kind: k }
          : emptyPoint(t, nowHourStart),
      );
    }
  }

  let nowIndex = 0;
  if (start != null && points.length > 0) {
    const guess = Math.floor((nowMs - start) / HOUR_MS);
    if (
      guess >= 0 &&
      guess < points.length &&
      points[guess].t <= nowMs &&
      nowMs < points[guess].t + HOUR_MS
    ) {
      nowIndex = guess;
    } else {
      const found = points.findIndex(
        (p) => p.t <= nowMs && nowMs < p.t + HOUR_MS,
      );
      nowIndex = found >= 0 ? found : 0;
    }
  }

  let peak: SeriesStat | null = null;
  let low: SeriesStat | null = null;
  let total = 0;
  let count = 0;
  for (const p of points) {
    if (p.aqi == null) continue;
    total += p.aqi;
    count += 1;
    if (!peak || p.aqi > peak.aqi) peak = { t: p.t, aqi: p.aqi };
    if (!low || p.aqi < low.aqi) low = { t: p.t, aqi: p.aqi };
  }

  let bestWindow: SeriesView['bestWindow'] = null;
  let bestMean = Infinity;
  for (let i = nowIndex; i < points.length - 1; i++) {
    const a = points[i].aqi;
    const b = points[i + 1].aqi;
    if (a == null || b == null) continue;
    const m = (a + b) / 2;
    if (m < bestMean) {
      bestMean = m;
      bestWindow = {
        from: points[i].t,
        to: points[i + 1].t + HOUR_MS,
        meanAqi: Math.round(m),
      };
    }
  }

  const runs: SeriesView['runs'] = [];
  for (const p of points) {
    if (p.aqi == null) continue;
    const band = bandForAqi(p.aqi);
    const last = runs.at(-1);
    // A run continues only when this hour directly follows it in the same band; a gap in the data ends it.
    if (last && last.band === band && last.to === p.t) last.to = p.t + HOUR_MS;
    else runs.push({ from: p.t, to: p.t + HOUR_MS, band });
  }

  return {
    range,
    timeZone,
    points,
    nowIndex,
    average: count ? Math.round(total / count) : null,
    peak,
    low,
    bestWindow,
    runs,
    trend: trendOf(series, nowHourStart),
  };
}
