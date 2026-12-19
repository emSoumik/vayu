import type {
  AirHistory,
  AirHistoryPoint,
  AirQualityResult,
} from '../../lib/air';

export type AirReadingState = 'fresh' | 'stale' | 'offline' | 'demo';

export type AirPollutant = {
  id: 'pm25' | 'pm10' | 'no2' | 'o3';
  label: string;
  value: number | null;
  unit: string;
  guide: number;
  note: string;
};

export type AirReading = {
  state: AirReadingState;
  aqi: number | null;
  category: string;
  observedAt: string | null;
  source: string;
  confidence: 'High' | 'Medium' | 'Unavailable';
  location: string;
  updatedLabel: string;
  trend: Array<{ time: string; aqi: number }>;
  pollutants: AirPollutant[];
};

export function trendFromHistory(
  history?: AirHistory | readonly AirHistoryPoint[] | null,
): Array<{ time: string; aqi: number }> {
  if (!history) return [];
  const points: readonly AirHistoryPoint[] = Array.isArray(history)
    ? history
    : 'today' in history && history.today && history.today.length > 0
      ? history.today
      : 'hourly' in history && history.hourly
        ? history.hourly
        : [];
  const result: Array<{ time: string; aqi: number }> = [];
  for (const pt of points) {
    if (typeof pt.usAqi === 'number' && Number.isFinite(pt.usAqi)) {
      const timeStr = pt.time.includes('T')
        ? pt.time.slice(11, 13)
        : pt.time.slice(0, 2);
      result.push({ time: timeStr, aqi: Math.round(pt.usAqi) });
    }
  }
  return result;
}

const demoPollutants: AirPollutant[] = [
  {
    id: 'pm25',
    label: 'PM2.5',
    value: 24,
    unit: 'µg/m³',
    guide: 60,
    note: 'Fine particles',
  },
  {
    id: 'pm10',
    label: 'PM10',
    value: 46,
    unit: 'µg/m³',
    guide: 100,
    note: 'Coarse particles',
  },
  {
    id: 'no2',
    label: 'NO₂',
    value: 18,
    unit: 'µg/m³',
    guide: 80,
    note: 'Traffic-related gas',
  },
  {
    id: 'o3',
    label: 'O₃',
    value: 52,
    unit: 'µg/m³',
    guide: 100,
    note: 'Ground ozone',
  },
];

function categoryForAqi(aqi: number | null): string {
  if (aqi == null) return 'No current value';
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for sensitive groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very unhealthy';
  return 'Hazardous';
}

function ageLabel(timestamp: string, now = new Date()): string {
  const observed = new Date(timestamp);
  if (Number.isNaN(observed.getTime())) return 'Observation time unavailable';
  const minutes = Math.max(
    0,
    Math.round((now.getTime() - observed.getTime()) / 60_000),
  );
  if (minutes < 2) return 'Updated just now';
  if (minutes < 60) return `Updated ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return `Updated ${hours} hr${hours === 1 ? '' : 's'} ago`;
}

function pollutant(
  id: AirPollutant['id'],
  label: string,
  value: number | null | undefined,
  guide: number,
  note: string,
): AirPollutant {
  return {
    id,
    label,
    value: typeof value === 'number' && Number.isFinite(value) ? value : null,
    unit: 'µg/m³',
    guide,
    note,
  };
}

/** Maps the typed provider result into display-safe copy and explicit provenance. */
export function getAirReading(
  result: AirQualityResult,
  isOnline = true,
  historyOrNow?: AirHistory | readonly AirHistoryPoint[] | Date | null,
  nowOrLater = new Date(),
): AirReading {
  const isDate = historyOrNow instanceof Date;
  const history = isDate ? null : historyOrNow;
  const now = isDate ? historyOrNow : nowOrLater;

  const provider = result.reading;
  const aqi = provider.usAqi ?? provider.europeanAqi;
  const sourceState: AirReadingState =
    provider.source === 'live'
      ? 'fresh'
      : provider.source === 'cached'
        ? 'stale'
        : 'demo';
  const state: AirReadingState = isOnline ? sourceState : 'offline';
  const source =
    provider.source === 'live'
      ? 'Open-Meteo modelled air data'
      : provider.source === 'cached'
        ? 'Cached Open-Meteo model output'
        : 'Illustrative Bengaluru fixture';
  const updated = ageLabel(provider.fetchedAt, now);

  const confidence: AirReading['confidence'] =
    !isOnline || aqi == null || provider.source === 'demo'
      ? 'Unavailable'
      : 'Medium';

  return {
    state,
    aqi,
    category: categoryForAqi(aqi),
    observedAt: provider.modelledAt ?? null,
    source,
    confidence,
    location: `${provider.location.name ?? 'Selected location'} model point`,
    updatedLabel:
      state === 'offline'
        ? `Offline · ${provider.source === 'demo' ? 'illustrative fixture shown' : updated.toLowerCase()}`
        : provider.source === 'demo'
          ? 'Demo data · not a live reading'
          : updated,
    trend: trendFromHistory(history),
    pollutants: [
      pollutant(
        'pm25',
        'PM2.5',
        provider.pollutants.pm2_5,
        60,
        'Fine particles',
      ),
      pollutant(
        'pm10',
        'PM10',
        provider.pollutants.pm10,
        100,
        'Coarse particles',
      ),
      pollutant(
        'no2',
        'NO₂',
        provider.pollutants.nitrogenDioxide,
        80,
        'Traffic-related gas',
      ),
      pollutant('o3', 'O₃', provider.pollutants.ozone, 100, 'Ground ozone'),
    ],
  };
}

/** Explicit showcase fixtures used only by the deterministic state preview. */
export function getSampleAirReading(
  state: AirReadingState = 'fresh',
): AirReading {
  if (state === 'offline') {
    return {
      state,
      aqi: null,
      category: 'Awaiting a connection',
      observedAt: null,
      source: 'Illustrative Bengaluru fixture',
      confidence: 'Unavailable',
      location: 'Bengaluru demo model point',
      updatedLabel: 'Offline · demo fixture has no live update',
      trend: [],
      pollutants: demoPollutants,
    };
  }

  return {
    state,
    aqi: 76,
    category: 'Moderate',
    observedAt: null,
    source: 'Illustrative Bengaluru fixture',
    confidence: 'Medium',
    location: 'Bengaluru demo model point',
    updatedLabel:
      state === 'stale'
        ? 'Demo preview · illustrative stale state'
        : 'Demo data · not a live reading',
    trend: [],
    pollutants: demoPollutants,
  };
}
