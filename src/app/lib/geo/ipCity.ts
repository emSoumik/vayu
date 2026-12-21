import type { SavedPlace } from '../../data/profile';

export interface IpCity {
  city: string;
  region: string | null;
  latitude: number;
  longitude: number;
  /** ISO 3166-1 alpha-2 country code of the visitor (from the edge), when known. */
  country?: string | null;
  /** IANA zone of the visitor (from the edge), when known. */
  timeZone?: string | null;
}

/** One lookup per session: every caller (first-run place, search ranking) shares it, and a caller's abort never cancels it for the others. */
let shared: Promise<IpCity | null> | null = null;
const SESSION_KEY = 'vayu.geo.ip';

/** Approximate city from the Cloudflare edge (`/api/geo`), fetched once per session. Null when unavailable. */
export function fetchIpCity(signal?: AbortSignal): Promise<IpCity | null> {
  if (!shared) {
    shared = (async () => {
      try {
        const saved =
          typeof sessionStorage !== 'undefined'
            ? sessionStorage.getItem(SESSION_KEY)
            : null;
        if (saved) return JSON.parse(saved) as IpCity;
      } catch {
        /* private mode */
      }
      const city = await loadIpCity();
      if (!city)
        shared = null; // a failure is retried by the next caller
      else
        try {
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(city));
        } catch {
          /* private mode */
        }
      return city;
    })();
  }
  const p = shared;
  if (!signal) return p;
  if (signal.aborted) return Promise.resolve(null);
  return new Promise((resolve) => {
    const onAbort = () => resolve(null);
    signal.addEventListener('abort', onAbort, { once: true });
    void p.then((v) => {
      signal.removeEventListener('abort', onAbort);
      resolve(v);
    });
  });
}

/** Test seam: forget the shared lookup. */
export function resetIpCity() {
  shared = null;
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* private mode */
  }
}

async function loadIpCity(): Promise<IpCity | null> {
  try {
    const res = await fetch('/api/geo');
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const d = data as (Partial<IpCity> & { timezone?: unknown }) | null;
    if (
      !d ||
      typeof d.city !== 'string' ||
      !Number.isFinite(d.latitude) ||
      !Number.isFinite(d.longitude)
    )
      return null;
    return {
      city: d.city,
      region: typeof d.region === 'string' ? d.region : null,
      latitude: d.latitude as number,
      longitude: d.longitude as number,
      country:
        typeof d.country === 'string' && d.country
          ? d.country.toUpperCase()
          : null,
      timeZone:
        typeof d.timezone === 'string' && d.timezone ? d.timezone : null,
    };
  } catch {
    return null;
  }
}

/** Just the visitor's country code, for ranking search results (null when the edge does not say). */
export async function fetchHomeCountry(
  signal?: AbortSignal,
): Promise<string | null> {
  return (await fetchIpCity(signal))?.country ?? null;
}

export function ipCityToPlace(c: IpCity): Omit<SavedPlace, 'id'> {
  return {
    name: c.city,
    area: c.region ? `${c.city}, ${c.region}` : c.city,
    kind: 'other',
    latitude: c.latitude,
    longitude: c.longitude,
    ...(c.country ? { countryCode: c.country } : {}),
    ...(c.timeZone ? { timeZone: c.timeZone } : {}),
  };
}
