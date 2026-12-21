/**
 * Current US AQI for many places in ONE Open-Meteo request (latitude and longitude take comma-separated lists),
 * kept in memory so reopening the search does not ask again. Anything that fails is simply absent.
 */
export const PLACE_AQI_URL =
  'https://air-quality-api.open-meteo.com/v1/air-quality';
export const PLACE_AQI_TTL_MS = 10 * 60_000;
const MAX_POINTS = 25;

export interface AqiPoint {
  latitude: number;
  longitude: number;
}

/** ~1 km: finer than the model grid, so neighbouring rows share one reading. */
export const aqiKey = (p: AqiPoint): string =>
  `${p.latitude.toFixed(2)},${p.longitude.toFixed(2)}`;

const MAX_PLACE_AQI_CACHE = 256;
const cache = new Map<string, { at: number; aqi: number | null }>();
const inFlight = new Map<string, Promise<void>>();

function setCachedAqi(
  key: string,
  value: { at: number; aqi: number | null },
): void {
  if (cache.has(key)) cache.delete(key);
  else if (cache.size >= MAX_PLACE_AQI_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

function raceSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(new Error('Cancelled.'));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new Error('Cancelled.'));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

/** undefined = not fetched (or expired); null = fetched, the model has no value there. */
export function cachedAqi(
  p: AqiPoint,
  now = Date.now(),
): number | null | undefined {
  const key = aqiKey(p);
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (now - hit.at >= PLACE_AQI_TTL_MS) {
    cache.delete(key);
    return undefined;
  }
  return hit.aqi;
}

/** Seeds the place-list cache when another view already fetched live AQI for these coordinates. */
export function seedPlaceAqi(
  p: AqiPoint,
  aqi: number | null,
  now = Date.now(),
): void {
  if (!Number.isFinite(p.latitude) || !Number.isFinite(p.longitude)) return;
  setCachedAqi(aqiKey(p), {
    at: now,
    aqi: aqi == null ? null : Math.round(aqi),
  });
}

/** Test hook. */
export function clearAqiCache(): void {
  cache.clear();
  inFlight.clear();
}

interface Entry {
  current?: { us_aqi?: unknown } | null;
}

/** Fetches every point that is not cached yet and stores the answers. Throws on a network or HTTP failure. */
export async function loadPlaceAqi(
  points: AqiPoint[],
  opts: { signal?: AbortSignal; fetch?: typeof fetch; now?: () => number } = {},
): Promise<void> {
  const now = opts.now ?? Date.now;
  const useDedupe = !opts.fetch;
  const todo = new Map<string, AqiPoint>();
  const pendingToAwait = new Set<Promise<void>>();
  for (const p of points) {
    if (!Number.isFinite(p.latitude) || !Number.isFinite(p.longitude)) continue;
    const k = aqiKey(p);
    if (cachedAqi(p, now()) !== undefined) continue;
    if (useDedupe && inFlight.has(k)) {
      pendingToAwait.add(inFlight.get(k)!);
      continue;
    }
    todo.set(k, p);
  }
  const keys = [...todo.keys()];
  const chunkPromises: Promise<void>[] = [];
  for (let i = 0; i < keys.length; i += MAX_POINTS) {
    const chunk = keys.slice(i, i + MAX_POINTS);
    const lat = chunk.map((k) => k.split(',')[0]).join(',');
    const lon = chunk.map((k) => k.split(',')[1]).join(',');
    const url = `${PLACE_AQI_URL}?latitude=${lat}&longitude=${lon}&current=us_aqi`;
    const work = (async () => {
      const res = await (opts.fetch ?? fetch)(
        url,
        useDedupe ? undefined : { signal: opts.signal },
      );
      if (!res.ok) throw new Error(`Air data request failed (${res.status}).`);
      const body: unknown = await res.json();
      // One location answers with an object, several with an array in request order.
      const list: Entry[] = Array.isArray(body)
        ? (body as Entry[])
        : [body as Entry];
      chunk.forEach((key, n) => {
        const v = Number(list[n]?.current?.us_aqi);
        setCachedAqi(key, {
          at: now(),
          aqi:
            list[n]?.current?.us_aqi == null || !Number.isFinite(v)
              ? null
              : Math.round(v),
        });
      });
    })();
    if (useDedupe) {
      const tracked = work.finally(() => {
        for (const key of chunk) {
          if (inFlight.get(key) === tracked) inFlight.delete(key);
        }
      });
      for (const key of chunk) inFlight.set(key, tracked);
      chunkPromises.push(tracked);
    } else {
      chunkPromises.push(work);
    }
  }
  if (chunkPromises.length > 0 || pendingToAwait.size > 0) {
    await raceSignal(
      Promise.all([...chunkPromises, ...pendingToAwait]),
      useDedupe ? opts.signal : undefined,
    );
  }
}
