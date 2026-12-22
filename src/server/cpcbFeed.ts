/** Turns data.gov.in's CPCB records (one per station and pollutant) into compact stations with their scales worked out. Pure. */
import {
  pollutantId,
  scaleFromSubIndices,
  type SubIndexInput,
} from '../app/lib/air/cpcb';

/** What the shared copy keeps per station. `StationReading` minus the distance. */
export interface CopyStation {
  name: string;
  latitude: number;
  longitude: number;
  measuredAt: string;
  indiaAqi: number;
  dominant: string;
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
}

const IST_MS = 5.5 * 60 * 60 * 1000;
/** A pollutant older than this behind the station's newest one is left out of the index. */
const SAME_WINDOW_MS = 3 * 60 * 60 * 1000;

const text = (v: unknown): string | null =>
  typeof v === 'string' && v.trim() !== '' && v.trim().toUpperCase() !== 'NA'
    ? v.trim()
    : null;

function num(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const t = text(v);
  if (t == null) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** "DD-MM-YYYY HH:MM:SS" on the wall clock in India (UTC+5:30), as an ISO time. Rejects dates that don't exist. */
export function parseIstTimestamp(value: unknown): string | null {
  const raw = text(value);
  const m =
    raw && /^(\d{2})-(\d{2})-(\d{4})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(raw);
  if (!m) return null;
  const [day, month, year, hour, minute, second] = m.slice(1).map(Number);
  const wall = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (
    wall.getUTCFullYear() !== year ||
    wall.getUTCMonth() !== month - 1 ||
    wall.getUTCDate() !== day ||
    wall.getUTCHours() !== hour ||
    wall.getUTCMinutes() !== minute
  )
    return null;
  return new Date(wall.getTime() - IST_MS).toISOString();
}

interface Draft {
  name: string;
  latitude: number;
  longitude: number;
  readings: { input: SubIndexInput; at: number }[];
}

/** Stations with a trustworthy India AQI. Everything else (no PM, under three pollutants, "NA", out of range) is dropped. */
export function parseCpcbRecords(records: unknown): CopyStation[] {
  if (!Array.isArray(records)) return [];
  const drafts = new Map<string, Draft>();
  // Nearly every record carries the same few times, and the free plan allows about 10 ms of CPU.
  const times = new Map<unknown, string | null>();
  const timeOf = (raw: unknown) => {
    let iso = times.get(raw);
    if (iso === undefined) times.set(raw, (iso = parseIstTimestamp(raw)));
    return iso;
  };
  for (const rec of records) {
    if (!rec || typeof rec !== 'object') continue;
    const r = rec as Record<string, unknown>;
    const name = text(r.station) ?? text(r.station_name);
    const latitude = num(r.latitude);
    const longitude = num(r.longitude);
    const pollutant = pollutantId(r.pollutant_id);
    const subIndex = num(r.avg_value ?? r.pollutant_avg);
    const iso = timeOf(r.last_update ?? r.last_updated);
    if (
      !name ||
      latitude == null ||
      longitude == null ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180 ||
      !pollutant ||
      subIndex == null ||
      !iso
    )
      continue;
    const key = `${name}|${latitude}|${longitude}`;
    const draft = drafts.get(key) ?? {
      name,
      latitude,
      longitude,
      readings: [],
    };
    draft.readings.push({
      input: { pollutant, subIndex },
      at: Date.parse(iso),
    });
    drafts.set(key, draft);
  }
  const out: CopyStation[] = [];
  for (const d of drafts.values()) {
    const newest = Math.max(...d.readings.map((x) => x.at));
    const scale = scaleFromSubIndices(
      d.readings
        .filter((x) => newest - x.at <= SAME_WINDOW_MS)
        .map((x) => x.input),
    );
    if (!scale) continue;
    out.push({
      name: d.name,
      latitude: d.latitude,
      longitude: d.longitude,
      measuredAt: new Date(newest).toISOString(),
      ...scale,
    });
  }
  return out;
}

/** A reading older than this is never shown. */
export const MAX_READING_AGE_MS = 3 * 60 * 60 * 1000;

export function haversineKm(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLng = (bLng - aLng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The nearest station with a reading at most 3 hours old inside `radiusKm`, measured from the (rounded) point. One with PM2.5 beats a nearer one without. Null when none. */
export function nearestStation(
  stations: readonly CopyStation[],
  latitude: number,
  longitude: number,
  radiusKm: number,
  now: number,
): (CopyStation & { distanceKm: number }) | null {
  let best: (CopyStation & { distanceKm: number }) | null = null;
  for (const s of stations) {
    const age = now - Date.parse(s.measuredAt);
    if (!(age <= MAX_READING_AGE_MS)) continue;
    const km = haversineKm(latitude, longitude, s.latitude, s.longitude);
    if (km > radiusKm) continue;
    if (best) {
      const full = s.usAqi != null;
      const bestFull = best.usAqi != null;
      if (full === bestFull ? km >= best.distanceKm : bestFull) continue;
    }
    best = { ...s, distanceKm: km };
  }
  return best && { ...best, distanceKm: Math.round(best.distanceKm * 10) / 10 };
}
