/**
 * One position lookup for the whole app, built so an approximate-only permission works as well as a precise one.
 * With approximate access the phone answers from cell towers and Wi-Fi: it can take longer than GPS, it can fail once while it warms up,
 * and its fix is often a few minutes old. So: never ask for high accuracy, accept a recent fix, and try twice before giving up.
 */
export interface Fix {
  latitude: number;
  longitude: number;
  /** Radius in metres the device is sure about, when it says. */
  accuracy?: number;
}

export interface PositionFailure {
  code?: number;
  message?: string;
}

export type PositionResult =
  { ok: true; fix: Fix } | { ok: false; error: PositionFailure | null };

const MIN = 60_000;
/** The second try waits longer and takes an older fix: a town does not move in half an hour. */
const TRIES: readonly PositionOptions[] = [
  { enableHighAccuracy: false, timeout: 8_000, maximumAge: 5 * MIN },
  { enableHighAccuracy: false, timeout: 15_000, maximumAge: 30 * MIN },
];
const DENIED = 1;

/** Wider than this, a fix says which town, not which neighbourhood. */
export const APPROXIMATE_M = 1500;
export const isApproximate = (fix: Pick<Fix, 'accuracy'>): boolean =>
  fix.accuracy != null && fix.accuracy >= APPROXIMATE_M;

function once(options: PositionOptions): Promise<PositionResult> {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const { latitude, longitude, accuracy } = coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          resolve({ ok: false, error: null });
          return;
        }
        resolve({
          ok: true,
          fix: {
            latitude,
            longitude,
            ...(Number.isFinite(accuracy) ? { accuracy } : {}),
          },
        });
      },
      (error) => resolve({ ok: false, error }),
      options,
    );
  });
}

/** Never throws. A refusal is final; a timeout or "unavailable" gets the second try. */
export async function currentPosition(): Promise<PositionResult> {
  if (typeof navigator === 'undefined' || !navigator.geolocation)
    return { ok: false, error: null };
  let result: PositionResult = { ok: false, error: null };
  for (const options of TRIES) {
    result = await once(options);
    if (result.ok || result.error?.code === DENIED) return result;
  }
  return result;
}

/** What to call a fix. An approximate one is named after its town: a neighbourhood would claim more than the device knows. */
export function nameForFix<T extends { name: string; area?: string }>(
  here: T,
  approximate: boolean,
): { name: string; area?: string } {
  const [town, ...rest] = (here.area ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (!approximate || !town)
    return { name: here.name, ...(here.area ? { area: here.area } : {}) };
  return { name: town, ...(rest.length ? { area: rest.join(', ') } : {}) };
}
