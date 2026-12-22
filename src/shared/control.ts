/** Live controls: the settings the owner changes from /admin, their safe defaults, and the shapes the server, the app and the admin panel exchange. Pure, so all three can import it. */

export type MapProvider = 'auto' | 'carto' | 'openfreemap';

export interface ControlSettings {
  routes: {
    enabled: boolean;
    /** OpenRouteService calls a day before Vayu moves to the backup router. The free plan allows 2,000. */
    dailyCap: number;
    /** OpenRouteService calls a minute. The free plan allows 40. */
    minuteCap: number;
    /** New trips one person may ask for. Repeats served from cache are free. */
    personPerMinute: number;
    personPerDay: number;
  };
  stations: {
    enabled: boolean;
    /** Show a nearby station's reading as Today's main number. Off: the estimate leads and the station sits beside it. */
    lead: boolean;
    radiusKm: number;
  };
  map: {
    provider: MapProvider;
    /** CARTO's browser key. Public by design: CARTO restricts it by website. */
    cartoKey: string;
  };
  /** Lifts the per-person limits. `null` is off; 'on' lasts until switched off; otherwise an ISO end time. */
  openHouse: string | null;
}

export const DEFAULT_SETTINGS: ControlSettings = {
  routes: {
    enabled: true,
    dailyCap: 1800,
    minuteCap: 35,
    personPerMinute: 10,
    personPerDay: 80,
  },
  stations: { enabled: true, lead: true, radiusKm: 15 },
  map: { provider: 'auto', cartoKey: '' },
  openHouse: null,
};

/** Hard edges for every number, enforced on the server whatever the panel sends. */
export const LIMITS = {
  dailyCap: { min: 0, max: 10_000 },
  minuteCap: { min: 0, max: 60 },
  personPerMinute: { min: 1, max: 60 },
  personPerDay: { min: 1, max: 1000 },
  radiusKm: { min: 2, max: 30 },
} as const;

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const bool = (value: unknown, fallback: boolean) =>
  typeof value === 'boolean' ? value : fallback;
const int = (
  value: unknown,
  fallback: number,
  { min, max }: { min: number; max: number },
) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback;

/** Turns anything (a stored row, a request body) into valid settings. Missing or bad fields keep `base`. */
export function parseSettings(
  value: unknown,
  base: ControlSettings = DEFAULT_SETTINGS,
): ControlSettings {
  const root = record(value);
  const routes = record(root.routes);
  const stations = record(root.stations);
  const map = record(root.map);
  const { openHouse } = root;
  return {
    routes: {
      enabled: bool(routes.enabled, base.routes.enabled),
      dailyCap: int(routes.dailyCap, base.routes.dailyCap, LIMITS.dailyCap),
      minuteCap: int(routes.minuteCap, base.routes.minuteCap, LIMITS.minuteCap),
      personPerMinute: int(
        routes.personPerMinute,
        base.routes.personPerMinute,
        LIMITS.personPerMinute,
      ),
      personPerDay: int(
        routes.personPerDay,
        base.routes.personPerDay,
        LIMITS.personPerDay,
      ),
    },
    stations: {
      enabled: bool(stations.enabled, base.stations.enabled),
      lead: bool(stations.lead, base.stations.lead),
      radiusKm: int(stations.radiusKm, base.stations.radiusKm, LIMITS.radiusKm),
    },
    map: {
      provider:
        map.provider === 'auto' ||
        map.provider === 'carto' ||
        map.provider === 'openfreemap'
          ? map.provider
          : base.map.provider,
      cartoKey:
        typeof map.cartoKey === 'string' &&
        /^[\w.-]{0,200}$/.test(map.cartoKey.trim())
          ? map.cartoKey.trim()
          : base.map.cartoKey,
    },
    openHouse:
      openHouse === null || openHouse === 'on'
        ? openHouse
        : typeof openHouse === 'string' && !Number.isNaN(Date.parse(openHouse))
          ? new Date(openHouse).toISOString()
          : base.openHouse,
  };
}

/** Whether the per-person limits are lifted right now. */
export function isOpenHouse(settings: ControlSettings, now: number): boolean {
  const { openHouse } = settings;
  return openHouse === 'on' || (!!openHouse && Date.parse(openHouse) > now);
}

/** GET /api/config: the only settings a visitor's browser ever sees. */
export interface PublicConfig {
  routes: { enabled: boolean };
  stations: { enabled: boolean; lead: boolean };
  map: { provider: MapProvider; cartoKey: string };
}

export function publicConfig(settings: ControlSettings): PublicConfig {
  return {
    routes: { enabled: settings.routes.enabled },
    stations: {
      enabled: settings.stations.enabled,
      lead: settings.stations.lead,
    },
    map: { ...settings.map },
  };
}

/** One nearby CPCB station, from GET /api/stations?lat=&lng= as `{ station: StationReading | null }`. */
export interface StationReading {
  name: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  /** ISO time the 24-hour averaging window ended. */
  measuredAt: string;
  /** CPCB's own index: the highest pollutant sub-index, on India's 0 to 500 scale. */
  indiaAqi: number;
  dominant: string;
  /** Worked out from CPCB's PM sub-indices (sub-index to µg/m³ to US AQI). Null without PM2.5. */
  usAqi: number | null;
  /** µg/m³, 24-hour average, worked back from the sub-index. */
  pm25: number | null;
  pm10: number | null;
}

/** Counters kept per UTC day. */
export type UsageMetric =
  | 'ors' // calls to OpenRouteService
  | 'backup' // trips answered by the backup router alone
  | 'cached' // trips answered from the shared cache
  | 'limited' // requests refused by a per-person limit
  | 'busy' // trips nobody could answer
  | 'stations'; // calls to data.gov.in

export interface UsageDay {
  /** UTC date, YYYY-MM-DD. */
  day: string;
  counts: Record<UsageMetric, number>;
}

export type AdminAuthState =
  | 'ok'
  | 'signed-out'
  /** ADMIN_PASSWORD is missing or shorter than 16 characters. */
  | 'no-password'
  /** The D1 binding is missing or its tables are not there. */
  | 'no-database';

/** GET /api/admin/state, and the answer to a successful PUT /api/admin/settings. */
export interface AdminState {
  settings: ControlSettings;
  /** Newest first, seven days at most, today always present. */
  usage: UsageDay[];
  stations: {
    hasKey: boolean;
    count: number;
    /** ISO time of the last good copy. */
    fetchedAt: string | null;
    /** Newest reading time in that copy. */
    measuredAt: string | null;
    lastError: string | null;
  };
  routes: { hasKey: boolean };
  /** Newest first, ten at most. */
  log: { at: string; what: string }[];
  build: { commit: string | null; branch: string | null };
  now: string;
}

export type CheckTarget =
  | 'openrouteservice'
  | 'valhalla'
  | 'openmeteo'
  | 'datagov'
  | 'carto'
  | 'openfreemap';

/** POST /api/admin/check `{ target }`. */
export interface CheckResult {
  target: CheckTarget;
  ok: boolean;
  ms: number;
  detail: string;
}
