/** Client for GET /api/stations: the nearest official CPCB station's reading, or null. Never throws; a miss is silence, not an error. */
import type { StationReading } from '../../../shared/control';
import { readStorage, writeStorage } from '../storage';

const HIT_MS = 15 * 60_000;
const MISS_MS = 5 * 60_000;
/** Same limit the server applies: an older reading is never shown. */
export const STATION_MAX_AGE_MS = 3 * 60 * 60_000;
const PREFIX = 'vayu.station.';

interface Entry {
  at: number;
  station: StationReading | null;
}

const memory = new Map<string, Entry>();
const inFlight = new Map<string, Promise<StationReading | null>>();

/** Two decimals is about a kilometre, which is all a station 3 km away can tell you. */
export const stationKey = (latitude: number, longitude: number): string =>
  `${latitude.toFixed(2)},${longitude.toFixed(2)}`;

const usable = (s: StationReading | null, now: number): boolean =>
  !s || now - Date.parse(s.measuredAt) <= STATION_MAX_AGE_MS;

function isEntry(v: unknown): v is Entry {
  if (!v || typeof v !== 'object') return false;
  const e = v as Partial<Entry>;
  if (typeof e.at !== 'number') return false;
  if (e.station === null) return true;
  const s = e.station as Partial<StationReading> | undefined;
  return (
    !!s &&
    typeof s.name === 'string' &&
    typeof s.indiaAqi === 'number' &&
    typeof s.distanceKm === 'number' &&
    typeof s.measuredAt === 'string'
  );
}

function fresh(entry: Entry | null, now: number): entry is Entry {
  return (
    !!entry &&
    now - entry.at < (entry.station ? HIT_MS : MISS_MS) &&
    usable(entry.station, now)
  );
}

/** What is already known for this spot, without a request. `undefined` means unknown. */
export function peekStation(
  latitude: number,
  longitude: number,
  now = Date.now(),
): StationReading | null | undefined {
  const key = stationKey(latitude, longitude);
  let entry = memory.get(key) ?? null;
  if (!entry) {
    const stored = readStorage<unknown>(PREFIX + key, null);
    if (isEntry(stored)) entry = stored;
  }
  if (!fresh(entry, now)) return undefined;
  memory.set(key, entry);
  return entry.station;
}

export function clearStationCache(): void {
  memory.clear();
  inFlight.clear();
  try {
    for (const k of Object.keys(window.localStorage))
      if (k.startsWith(PREFIX)) window.localStorage.removeItem(k);
  } catch {
    /* storage unavailable */
  }
}

function isReading(v: unknown): v is StationReading {
  if (!v || typeof v !== 'object') return false;
  const s = v as Partial<StationReading>;
  return (
    typeof s.name === 'string' &&
    typeof s.indiaAqi === 'number' &&
    Number.isFinite(s.indiaAqi) &&
    typeof s.distanceKm === 'number' &&
    typeof s.measuredAt === 'string' &&
    Number.isFinite(Date.parse(s.measuredAt)) &&
    (s.usAqi === null || typeof s.usAqi === 'number')
  );
}

/** The station for a spot. `force` skips the 15-minute cache (pull to refresh). */
export function loadStation(
  latitude: number,
  longitude: number,
  { force = false, now = Date.now() }: { force?: boolean; now?: number } = {},
): Promise<StationReading | null> {
  const key = stationKey(latitude, longitude);
  if (!force) {
    const known = peekStation(latitude, longitude, now);
    if (known !== undefined) return Promise.resolve(known);
  }
  const pending = inFlight.get(key);
  if (pending) return pending;
  const [lat, lng] = key.split(',');
  const request = (async () => {
    try {
      const res = await fetch(`/api/stations?lat=${lat}&lng=${lng}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const body = (await res.json()) as { station?: unknown };
      const station =
        isReading(body.station) && usable(body.station, Date.now())
          ? body.station
          : null;
      const entry: Entry = { at: Date.now(), station };
      memory.set(key, entry);
      writeStorage(PREFIX + key, entry);
      return station;
    } catch {
      return null; // a network failure is not cached: the next look tries again
    } finally {
      inFlight.delete(key);
    }
  })();
  inFlight.set(key, request);
  return request;
}
