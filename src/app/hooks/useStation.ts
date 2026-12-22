import { useCallback, useEffect, useState } from 'react';
import type { StationReading } from '../../shared/control';
import { isWithinIndiaBounds } from '../data/navigation';
import { getConfig } from '../lib/config';
import { loadStation, peekStation, stationKey } from '../lib/air/station';

export interface UseStation {
  /** The nearest official station for exactly this place, or null. Never another place's. */
  station: StationReading | null;
  /** The owner's switch: when false the station sits beside the estimate instead of leading it. */
  lead: boolean;
  /** Fetches again, skipping the 15-minute cache. */
  refresh: () => void;
}

interface Settled {
  key: string;
  station: StationReading | null;
  lead: boolean;
}

/** The official CPCB station near a place in India. Silent on failure: no station is simply the model estimate. */
export function useStation(place: {
  latitude: number;
  longitude: number;
}): UseStation {
  const { latitude, longitude } = place;
  const inIndia = isWithinIndiaBounds({ lat: latitude, lng: longitude });
  const key = inIndia ? stationKey(latitude, longitude) : null;
  const [settled, setSettled] = useState<Settled | null>(null);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    void (async () => {
      const config = await getConfig();
      if (!alive) return;
      if (!config.stations.enabled) {
        setSettled({ key, station: null, lead: false });
        return;
      }
      const force = bump > 0;
      const known = force ? undefined : peekStation(latitude, longitude);
      const station =
        known !== undefined
          ? known
          : await loadStation(latitude, longitude, { force });
      if (alive) setSettled({ key, station, lead: config.stations.lead });
    })();
    return () => {
      alive = false;
    };
  }, [key, latitude, longitude, bump]);

  const refresh = useCallback(() => setBump((n) => n + 1), []);
  const mine = settled && key && settled.key === key ? settled : null;
  return {
    station: mine?.station ?? null,
    lead: mine?.lead ?? true,
    refresh,
  };
}
