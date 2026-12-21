/** Loads the real reading for the place the visitor picked and reports it upward. Renders nothing. Mounted only while a place is picked, keyed by place id. */
import { useEffect, useMemo } from 'react';
import { useAirQuality } from '../../hooks/useAirQuality';
import type { SavedPlace } from '../../data/profile';
import { provenanceOf } from '../lib/summary';

export interface LiveReading {
  placeId: string;
  /** Rounded live AQI, or null while loading / when there is no real reading (demo and offline values are never shown as live). */
  aqi: number | null;
  loading: boolean;
}

export function LiveAir({
  place,
  onChange,
}: {
  place: SavedPlace;
  onChange: (v: LiveReading | null) => void;
}) {
  const { id, name, latitude, longitude } = place;
  const location = useMemo(
    () => ({ id, name, latitude, longitude }),
    [id, name, latitude, longitude],
  );
  const air = useAirQuality(location);
  // useAirQuality keeps the previous place's result while the next loads: never report it as this place's.
  const loc = air.result?.reading.location;
  const sameSpot =
    !!loc &&
    Math.abs(loc.latitude - latitude) < 1e-6 &&
    Math.abs(loc.longitude - longitude) < 1e-6;
  const reading = sameSpot ? air.reading : null;
  const kind = reading ? provenanceOf(reading) : null;
  const aqi =
    reading && reading.aqi != null && (kind === 'modelled' || kind === 'cached')
      ? Math.round(reading.aqi)
      : null;
  const loading = air.loading && !reading;
  useEffect(() => {
    onChange({ placeId: id, aqi, loading });
  }, [id, aqi, loading, onChange]);
  useEffect(() => () => onChange(null), [onChange]);
  return null;
}
