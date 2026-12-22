/** The shared CPCB copy: one lease-guarded fetch from data.gov.in feeds every visitor, kept in D1. A failed fetch never replaces the good copy. */
import type { StationReading } from '../shared/control';
import { count } from './control/usage';
import { getSettings } from './control/settings';
import type { D1Database, Env } from './control/db';
import { nearestStation, parseCpcbRecords, type CopyStation } from './cpcbFeed';

const RESOURCE_ID = '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';
const STALE_MS = 30 * 60_000;
const LEASE_MS = 90_000;
const BACKOFF_MS = 10 * 60_000;
const REFUSED_BACKOFF_MS = 60 * 60_000;
const TIMEOUT_MS = 20_000;
const TRIES = 3;
/** Cloudflare ends background work after 30 s, so a retry there must start early enough to finish. */
const BACKGROUND_RETRY_BEFORE_MS = 8_000;
const ROW_TTL_MS = 60_000;
const USER_AGENT =
  'Mozilla/5.0 (compatible; Vayu/1.0; +https://github.com/emSoumik/vayu)';

interface CopyRow {
  json: string;
  fetched_at: string | null;
  measured_at: string | null;
  count: number;
  last_error: string | null;
  lease_until: number;
}

class FeedError extends Error {
  constructor(
    message: string,
    readonly retry: boolean,
    readonly refused = false,
  ) {
    super(message);
  }
}

/** One download. Messages are plain words and never carry the URL or the key. */
async function download(key: string): Promise<unknown[]> {
  const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?api-key=${encodeURIComponent(key)}&format=json&limit=10000`;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { 'user-agent': USER_AGENT, accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new FeedError('data.gov.in did not answer in time.', true);
  }
  if (res.status === 401 || res.status === 403)
    throw new FeedError(
      'data.gov.in refused the key. Check that it is correct and still active.',
      false,
      true,
    );
  if (!res.ok)
    throw new FeedError(
      `data.gov.in answered with an error (HTTP ${res.status}).`,
      res.status === 429 || res.status >= 500,
    );
  try {
    const body = (await res.json()) as { records?: unknown };
    return Array.isArray(body.records) ? body.records : [];
  } catch {
    throw new FeedError('data.gov.in sent something unreadable.', true);
  }
}

async function downloadWithRetry(
  env: Env,
  key: string,
  background: boolean,
): Promise<unknown[]> {
  const startedAt = Date.now();
  let last: FeedError = new FeedError(
    'data.gov.in could not be reached.',
    true,
  );
  for (let i = 0; i < TRIES; i++) {
    if (background && Date.now() - startedAt > BACKGROUND_RETRY_BEFORE_MS)
      break;
    if (i > 0) await new Promise((r) => setTimeout(r, 500 * i));
    await count(env, 'stations');
    try {
      return await download(key);
    } catch (e) {
      if (!(e instanceof FeedError)) throw e;
      last = e;
      if (!e.retry) break;
    }
  }
  throw last;
}

async function readRow(db: D1Database): Promise<CopyRow | null> {
  return db
    .prepare(
      'SELECT json, fetched_at, measured_at, count, last_error, lease_until FROM station_copy WHERE id = 1',
    )
    .first<CopyRow>();
}

async function recordError(
  db: D1Database,
  message: string,
  waitMs: number,
  now: number,
): Promise<void> {
  await db
    .prepare(
      'UPDATE station_copy SET last_error = ?, lease_until = ? WHERE id = 1',
    )
    .bind(message, now + waitMs)
    .run();
}

/**
 * Fetches a fresh copy and stores it. A crowd causes one upstream call: the lease is one atomic UPDATE.
 * Called on its own (the admin's button) it also steps over a back-off wait; the button's own fetch holds the lease for 90 s, a background fetch or a back-off for 10 minutes or more. The background one also gives up if another request has just stored a fresh copy.
 */
export async function refreshStations(
  env: Env,
  { honourBackoff = false, now = Date.now() } = {},
): Promise<{ ok: boolean; error?: string }> {
  const db = env.DB;
  if (!db) return { ok: false, error: 'No database is connected.' };
  const key = env.DATA_GOV_IN_API_KEY?.trim();
  try {
    await db
      .prepare("INSERT OR IGNORE INTO station_copy (id, json) VALUES (1, '[]')")
      .run();
    if (!key) {
      const error = 'No data.gov.in key is set.';
      await db
        .prepare('UPDATE station_copy SET last_error = ? WHERE id = 1')
        .bind(error)
        .run();
      return { ok: false, error };
    }
    const lease = await db
      .prepare(
        honourBackoff
          ? 'UPDATE station_copy SET lease_until = ? WHERE id = 1 AND lease_until < ? AND (fetched_at IS NULL OR fetched_at < ?) RETURNING id'
          : 'UPDATE station_copy SET lease_until = ? WHERE id = 1 AND (lease_until < ? OR lease_until > ? + 120000) RETURNING id',
      )
      .bind(
        ...(honourBackoff
          ? [now + BACKOFF_MS, now, new Date(now - STALE_MS).toISOString()]
          : [now + LEASE_MS, now, now]),
      )
      .first();
    if (!lease) return { ok: false, error: 'A refresh is already under way.' };
    try {
      const stations = parseCpcbRecords(
        await downloadWithRetry(env, key, honourBackoff),
      );
      if (!stations.length) {
        const error = 'data.gov.in sent no usable readings.';
        await recordError(db, error, BACKOFF_MS, now);
        return { ok: false, error };
      }
      const measured = stations.reduce(
        (m, s) => (s.measuredAt > m ? s.measuredAt : m),
        '',
      );
      await db
        .prepare(
          'UPDATE station_copy SET json = ?, fetched_at = ?, measured_at = ?, count = ?, last_error = NULL, lease_until = 0 WHERE id = 1',
        )
        .bind(
          JSON.stringify(stations),
          new Date(now).toISOString(),
          measured,
          stations.length,
        )
        .run();
      memo = null;
      return { ok: true };
    } catch (e) {
      const error =
        e instanceof FeedError ? e.message : 'The station refresh failed.';
      await recordError(
        db,
        error,
        e instanceof FeedError && e.refused ? REFUSED_BACKOFF_MS : BACKOFF_MS,
        now,
      ).catch(() => undefined);
      return { ok: false, error };
    }
  } catch {
    return { ok: false, error: 'The database could not be reached.' };
  }
}

interface Memo {
  db: D1Database;
  at: number;
  row: CopyRow | null;
  stations: CopyStation[];
}
let memo: Memo | null = null;
let memoInFlight: Promise<Memo> | null = null;

/** The copy, re-read from D1 at most once a minute per isolate. */
async function loadCopy(db: D1Database, now: number): Promise<Memo> {
  if (memo && memo.db === db && now - memo.at < ROW_TTL_MS) return memo;
  memoInFlight ??= (async () => {
    const row = await readRow(db);
    let stations: CopyStation[] = [];
    if (row?.fetched_at) {
      try {
        const parsed: unknown = JSON.parse(row.json);
        if (Array.isArray(parsed)) stations = parsed as CopyStation[];
      } catch {
        /* a damaged copy reads as empty */
      }
    }
    memo = { db, at: now, row, stations };
    return memo;
  })().finally(() => {
    memoInFlight = null;
  });
  return memoInFlight;
}

export function clearStationMemo(): void {
  memo = null;
  memoInFlight = null;
}

/** The nearest fresh official reading for a point, or null for any reason at all: off, no key, no database, no copy, far, stale. Never throws. */
export async function stationNear(
  env: Env,
  latitude: number,
  longitude: number,
  waitUntil?: (promise: Promise<unknown>) => void,
  now = Date.now(),
): Promise<StationReading | null> {
  try {
    const db = env.DB;
    if (!db || !env.DATA_GOV_IN_API_KEY?.trim()) return null;
    const { stations: setting } = await getSettings(env);
    if (!setting.enabled) return null;
    const copy = await loadCopy(db, now);
    const fetchedAt = copy.row?.fetched_at
      ? Date.parse(copy.row.fetched_at)
      : 0;
    if (
      now - fetchedAt > STALE_MS &&
      (copy.row?.lease_until ?? 0) < now &&
      waitUntil
    ) {
      waitUntil(refreshStations(env, { honourBackoff: true, now }));
    }
    const found = nearestStation(
      copy.stations,
      latitude,
      longitude,
      setting.radiusKm,
      now,
    );
    if (!found) return null;
    return {
      name: found.name,
      latitude: found.latitude,
      longitude: found.longitude,
      distanceKm: found.distanceKm,
      measuredAt: found.measuredAt,
      indiaAqi: found.indiaAqi,
      dominant: found.dominant,
      usAqi: found.usAqi,
      pm25: found.pm25,
      pm10: found.pm10,
    };
  } catch {
    return null;
  }
}
