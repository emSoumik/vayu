import { useEffect, useMemo, useState } from 'react';
import { readLastFix, rememberFix } from '../lib/geo/lastFix';

export type HereSource = 'gps' | 'lastFix' | 'place';

export interface Here {
  latitude: number;
  longitude: number;
  source: HereSource;
}

/**
 * Where the visitor is, for "nearest" ranking: a fresh device fix when location permission is already granted (this
 * never shows a permission prompt), else the last fix from the past day, else `fallback` (the active place).
 * `enabled: false` skips the device lookup.
 */
export function useHere(
  fallback: { latitude: number; longitude: number },
  opts: { enabled?: boolean } = {},
): Here {
  const enabled = opts.enabled ?? true;
  const [fix, setFix] = useState<{
    latitude: number;
    longitude: number;
    source: HereSource;
  } | null>(() => {
    const last = enabled ? readLastFix() : null;
    return last
      ? {
          latitude: last.latitude,
          longitude: last.longitude,
          source: 'lastFix',
        }
      : null;
  });

  useEffect(() => {
    if (
      !enabled ||
      typeof navigator === 'undefined' ||
      !navigator.geolocation ||
      !navigator.permissions?.query
    )
      return;
    let alive = true;
    navigator.permissions
      .query({ name: 'geolocation' as PermissionName })
      .then((status) => {
        if (!alive || status.state !== 'granted') return;
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => {
            if (
              !alive ||
              !Number.isFinite(coords.latitude) ||
              !Number.isFinite(coords.longitude)
            )
              return;
            rememberFix(coords);
            setFix({
              latitude: coords.latitude,
              longitude: coords.longitude,
              source: 'gps',
            });
          },
          () => undefined,
          { timeout: 10_000, maximumAge: 5 * 60_000 },
        );
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [enabled]);

  const lat = fix?.latitude ?? fallback.latitude;
  const lng = fix?.longitude ?? fallback.longitude;
  const source: HereSource = fix?.source ?? 'place';
  return useMemo(
    () => ({ latitude: lat, longitude: lng, source }),
    [lat, lng, source],
  );
}
