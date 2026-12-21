import {
  createDemoAir,
  type AirLocation,
  type AirQualityResult,
} from './airQuality';
import { buildHistory, type AirHistory, type AirHistoryPoint } from './history';
import {
  DEFAULT_TIME_ZONE,
  HOUR_MS,
  constantZoneOffsetMs,
  isValidTimeZone,
  localDateKey,
  localHourString,
  shiftDateKey,
  startOfLocalDay,
  zoneOffsetMs,
  zoneParts,
} from './time';

/** Days of sample data before today and after it, matching what the live request loads. */
const DAYS_BACK = 6;
const DAYS_AHEAD = 2;

/** A stable 0..1 value for (seed, n). No randomness: the same place and hour always give the same number. */
function hash01(seed: number, n: number): number {
  let h =
    (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^
      Math.imul(n + 1, 0xc2b2ae35)) >>>
    0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39) >>> 0;
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

const seedFor = (l: AirLocation) =>
  Math.round(l.latitude * 100) * 7919 + Math.round(l.longitude * 100) * 104729;

/** Bell curve around an hour of day that wraps at midnight. */
function bump(hour: number, centre: number, spread: number): number {
  const d = Math.min(Math.abs(hour - centre), 24 - Math.abs(hour - centre));
  return Math.exp(-0.5 * (d / spread) ** 2);
}

type Breakpoints = ReadonlyArray<readonly [number, number, number, number]>;
// US EPA breakpoints (concentration low/high, index low/high).
const PM25_BP: Breakpoints = [
  [0, 12, 0, 50],
  [12.1, 35.4, 51, 100],
  [35.5, 55.4, 101, 150],
  [55.5, 150.4, 151, 200],
  [150.5, 250.4, 201, 300],
  [250.5, 500.4, 301, 500],
];
const PM10_BP: Breakpoints = [
  [0, 54, 0, 50],
  [55, 154, 51, 100],
  [155, 254, 101, 150],
  [255, 354, 151, 200],
  [355, 424, 201, 300],
  [425, 604, 301, 500],
];

function subIndex(value: number, table: Breakpoints): number {
  for (const [cLo, cHi, iLo, iHi] of table) {
    if (value <= cHi)
      return Math.round(
        iLo + ((Math.max(value, cLo) - cLo) / (cHi - cLo)) * (iHi - iLo),
      );
  }
  return 500;
}

const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);

function computeSampleValues(
  seed: number,
  phaseA: number,
  phaseB: number,
  hour: number,
  dayIndex: number,
  index: number,
) {
  // Slow weather: a few days better, a few worse.
  const drift =
    1 +
    0.3 * Math.sin(dayIndex * 0.9 + phaseA) +
    0.14 * Math.sin(dayIndex * 2.3 + phaseB);
  const rush =
    1 +
    0.62 * bump(hour, 8.5, 1.6) +
    0.9 * bump(hour, 19.5, 2) -
    0.34 * bump(hour, 14.5, 3) -
    0.16 * bump(hour, 3.5, 2.5) +
    0.1 * bump(hour, 23, 2);
  const texture = 0.94 + hash01(seed, index) * 0.12;
  const pm25 = 24 * drift * rush * texture;
  const pm10 =
    pm25 * (1.75 + 0.15 * hash01(seed, index + 5000)) + 6 * bump(hour, 14, 3);
  const no2 =
    12 *
    drift *
    (1 + 0.8 * bump(hour, 8.5, 1.6) + 1.0 * bump(hour, 19.5, 1.8)) *
    texture;
  const o3 =
    (26 + 56 * bump(hour, 14.5, 3.2)) *
    (0.9 + 0.2 * Math.sin(dayIndex * 1.3 + phaseB)) *
    texture;
  const pm25r = Math.round(pm25);
  const pm10r = Math.round(pm10);
  return {
    usAqi: Math.max(subIndex(pm25r, PM25_BP), subIndex(pm10r, PM10_BP)),
    pm25: pm25r,
    pm10: pm10r,
    no2: Math.round(no2),
    o3: Math.round(o3),
  };
}

/**
 * Deterministic illustrative history for sample mode: a morning and an evening rush peak, a slow multi-day
 * drift and a little hour-to-hour texture, in the place's own timezone (Asia/Kolkata when unknown).
 * Six days back, today, and two days ahead, like the live request. PM2.5, PM10, NO2 and O3 are consistent
 * with each other and the AQI is derived from them. Nothing here is a measurement.
 */
export function buildSampleHistory(
  location: AirLocation,
  now: Date = new Date(),
): AirHistory {
  const timeZone = isValidTimeZone(location.timeZone)
    ? location.timeZone
    : DEFAULT_TIME_ZONE;
  const seed = seedFor(location);
  const phaseA = hash01(seed, 9001) * Math.PI * 2;
  const phaseB = hash01(seed, 9002) * Math.PI * 2;
  const todayKey = localDateKey(now.getTime(), timeZone);
  const first = startOfLocalDay(shiftDateKey(todayKey, -DAYS_BACK), timeZone)!;
  const end = startOfLocalDay(
    shiftDateKey(todayKey, DAYS_AHEAD + 1),
    timeZone,
  )!;
  const todayStart = startOfLocalDay(todayKey, timeZone)!;
  const fixedOffset = constantZoneOffsetMs(first, end, timeZone);
  const scratch = new Date(0);

  const hourly: AirHistoryPoint[] = [];
  for (let t = first, i = 0; t < end; t += HOUR_MS, i++) {
    let hour: number;
    let time: string;
    if (fixedOffset != null) {
      scratch.setTime(t + fixedOffset);
      const h = scratch.getUTCHours();
      hour = h + scratch.getUTCMinutes() / 60;
      time = `${scratch.getUTCFullYear()}-${pad2(scratch.getUTCMonth() + 1)}-${pad2(scratch.getUTCDate())}T${pad2(h)}:00`;
    } else {
      const p = zoneParts(t, timeZone);
      hour = p.hour + p.minute / 60;
      time = localHourString(t, timeZone);
    }
    const dayIndex = Math.round(
      (t - todayStart) / (24 * HOUR_MS) - 0.5 + hour / 24,
    );
    hourly.push({
      time,
      ...computeSampleValues(seed, phaseA, phaseB, hour, dayIndex, i),
    });
  }

  return buildHistory(hourly, location, now.toISOString(), 'sample', {
    timeZone,
    utcOffsetSeconds: Math.round(
      (fixedOffset ?? zoneOffsetMs(now.getTime(), timeZone)) / 1000,
    ),
    now,
  });
}

/**
 * The "current air" for sample mode: the demo fixture (source 'demo', no network) carrying the sample series'
 * values for this hour, so the big number agrees with the chart.
 */
export function createSampleAir(
  location: AirLocation,
  now: Date = new Date(),
): AirQualityResult {
  const demo = createDemoAir(location, now.toISOString());
  const timeZone = isValidTimeZone(location.timeZone)
    ? location.timeZone
    : DEFAULT_TIME_ZONE;
  const seed = seedFor(location);
  const phaseA = hash01(seed, 9001) * Math.PI * 2;
  const phaseB = hash01(seed, 9002) * Math.PI * 2;
  const nowMs = now.getTime();
  const todayKey = localDateKey(nowMs, timeZone);
  const first = startOfLocalDay(shiftDateKey(todayKey, -DAYS_BACK), timeZone)!;
  const todayStart = startOfLocalDay(todayKey, timeZone)!;
  const end = startOfLocalDay(
    shiftDateKey(todayKey, DAYS_AHEAD + 1),
    timeZone,
  )!;
  const offset = constantZoneOffsetMs(first, end, timeZone);
  const nowHour =
    offset != null
      ? new Date(nowMs + offset).getUTCHours()
      : zoneParts(nowMs, timeZone).hour;
  const values = (() => {
    if (offset != null) {
      const slotMs = todayStart + nowHour * HOUR_MS;
      const index = Math.floor((slotMs - first) / HOUR_MS);
      const localDate = new Date(slotMs + offset);
      const hour = localDate.getUTCHours() + localDate.getUTCMinutes() / 60;
      const dayIndex = Math.round(
        (slotMs - todayStart) / (24 * HOUR_MS) - 0.5 + hour / 24,
      );
      return computeSampleValues(
        seed,
        phaseA,
        phaseB,
        hour,
        dayIndex,
        Math.max(0, index),
      );
    }
    const history = buildSampleHistory(location, now);
    const point = history.today.find(
      (p) => Number(p.time.slice(11, 13)) === nowHour,
    );
    return point
      ? {
          usAqi: point.usAqi ?? demo.usAqi ?? 0,
          pm25: point.pm25 ?? demo.pollutants.pm2_5,
          pm10: point.pm10 ?? demo.pollutants.pm10,
          no2: point.no2 ?? demo.pollutants.nitrogenDioxide,
          o3: point.o3 ?? demo.pollutants.ozone,
        }
      : null;
  })();
  const reading = values
    ? {
        ...demo,
        usAqi: values.usAqi,
        pollutants: {
          ...demo.pollutants,
          pm2_5: values.pm25,
          pm10: values.pm10,
          nitrogenDioxide: values.no2,
          ozone: values.o3,
        },
      }
    : demo;
  return { reading, status: 'Demo air data' };
}
