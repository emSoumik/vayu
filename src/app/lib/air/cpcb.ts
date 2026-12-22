/** CPCB scale maths. data.gov.in's `avg_value` is a sub-index (0 to 500), not µg/m³: this works the PM sub-indices back to concentrations and on to US AQI. Pure, shared by the server and the app. */

export type CpcbPollutant =
  'PM2.5' | 'PM10' | 'NO2' | 'SO2' | 'CO' | 'O3' | 'NH3' | 'Pb';

const ALIASES: Record<string, CpcbPollutant> = {
  'PM2.5': 'PM2.5',
  PM25: 'PM2.5',
  'PM_2.5': 'PM2.5',
  PM10: 'PM10',
  NO2: 'NO2',
  SO2: 'SO2',
  CO: 'CO',
  O3: 'O3',
  OZONE: 'O3',
  NH3: 'NH3',
  PB: 'Pb',
};

/** Maps the feed's pollutant names ("PM2.5", "OZONE") to one spelling, or null when unknown. */
export function pollutantId(raw: unknown): CpcbPollutant | null {
  if (typeof raw !== 'string') return null;
  return ALIASES[raw.toUpperCase().replace(/\s+/g, '')] ?? null;
}

/** CPCB sub-index breakpoints (shared by every pollutant). */
const SUB_INDEX = [0, 50, 100, 200, 300, 400, 500];
/** µg/m³ at each sub-index breakpoint. */
const CONC = {
  'PM2.5': [0, 30, 60, 90, 120, 250, 380],
  PM10: [0, 50, 100, 250, 350, 430, 510],
} as const;

function lerp(
  x: number,
  xs: readonly number[],
  ys: readonly number[],
): number | null {
  if (!Number.isFinite(x) || x < xs[0] || x > xs[xs.length - 1]) return null;
  for (let i = 1; i < xs.length; i++) {
    if (x <= xs[i]) {
      return (
        ys[i - 1] +
        ((x - xs[i - 1]) / (xs[i] - xs[i - 1])) * (ys[i] - ys[i - 1])
      );
    }
  }
  return null;
}

/** µg/m³ (24 h average) for a PM sub-index, to one decimal. Null outside 0 to 500. */
export function subIndexToConcentration(
  pollutant: 'PM2.5' | 'PM10',
  subIndex: number,
): number | null {
  const c = lerp(subIndex, SUB_INDEX, CONC[pollutant]);
  return c == null ? null : Math.round(c * 10) / 10;
}

/** EPA 2024 breakpoints: [concentration low, high, index low, high]. */
const US_PM25: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 9, 0, 50],
  [9.1, 35.4, 51, 100],
  [35.5, 55.4, 101, 150],
  [55.5, 125.4, 151, 200],
  [125.5, 225.4, 201, 300],
  [225.5, 325.4, 301, 500],
];
const US_PM10: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 54, 0, 50],
  [55, 154, 51, 100],
  [155, 254, 101, 150],
  [255, 354, 151, 200],
  [355, 424, 201, 300],
  [425, 604, 301, 500],
];

function usSub(
  table: ReadonlyArray<readonly [number, number, number, number]>,
  conc: number,
  decimals: number,
): number {
  const f = 10 ** decimals;
  const c = Math.floor(conc * f + 1e-9) / f; // EPA truncates, it does not round
  const last = table[table.length - 1];
  if (c >= last[1]) return last[3];
  const row = table.find((r) => c <= r[1]) ?? last;
  const [cLo, cHi, iLo, iHi] = row;
  return Math.round(
    ((iHi - iLo) / (cHi - cLo)) * (Math.max(c, cLo) - cLo) + iLo,
  );
}

/** US AQI (EPA 2024) from 24 h PM concentrations in µg/m³: the higher of the two wins. Null without PM2.5, since PM10 alone would make bad air look cleaner than it is. */
export function usAqiFromPm(
  pm25: number | null,
  pm10: number | null,
): number | null {
  if (pm25 == null || pm25 < 0) return null;
  const fine = usSub(US_PM25, pm25, 1);
  return pm10 != null && pm10 >= 0
    ? Math.max(fine, usSub(US_PM10, pm10, 0))
    : fine;
}

export interface SubIndexInput {
  pollutant: CpcbPollutant;
  subIndex: number;
}

export interface StationScale {
  indiaAqi: number;
  dominant: CpcbPollutant;
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
}

/**
 * India AQI is the highest sub-index, and only counts with at least three pollutants of which one is PM2.5 or PM10.
 * Values outside 0 to 500 are dropped, not clamped.
 */
export function scaleFromSubIndices(
  inputs: readonly SubIndexInput[],
): StationScale | null {
  const best = new Map<CpcbPollutant, number>();
  for (const { pollutant, subIndex } of inputs) {
    if (!Number.isFinite(subIndex) || subIndex < 0 || subIndex > 500) continue;
    best.set(pollutant, Math.max(best.get(pollutant) ?? 0, subIndex));
  }
  if (best.size < 3 || !(best.has('PM2.5') || best.has('PM10'))) return null;
  let dominant: CpcbPollutant = 'PM2.5';
  let top = -1;
  for (const [p, v] of best) {
    if (v > top) {
      top = v;
      dominant = p;
    }
  }
  const si25 = best.get('PM2.5');
  const si10 = best.get('PM10');
  const pm25 = si25 == null ? null : subIndexToConcentration('PM2.5', si25);
  const pm10 = si10 == null ? null : subIndexToConcentration('PM10', si10);
  return {
    indiaAqi: Math.round(top),
    dominant,
    usAqi: usAqiFromPm(pm25, pm10),
    pm25,
    pm10,
  };
}

/** India AQI category by its own bands (not the US ones). */
export type IndiaBand =
  'good' | 'satisfactory' | 'moderate' | 'poor' | 'veryPoor' | 'severe';

export function indiaBand(index: number): IndiaBand {
  if (index <= 50) return 'good';
  if (index <= 100) return 'satisfactory';
  if (index <= 200) return 'moderate';
  if (index <= 300) return 'poor';
  if (index <= 400) return 'veryPoor';
  return 'severe';
}
