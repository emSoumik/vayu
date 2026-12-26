/** Turns a chosen row into a place, and remembers it: recent searches, and what was picked for which words. */
import { useEffect, useRef, useState } from 'react';
import type { LocationPoint } from '../../data/navigation';
import { findDuplicatePlace, usePlaces } from '../../context/PlacesContext';
import { useI18n } from '../../i18n/useI18n';
import { rememberFix } from '../../lib/geo/lastFix';
import {
  readPicks,
  recordPick,
  type PlacePick,
} from '../../lib/geo/pickHistory';
import { reverseLocality } from '../../lib/geo/places';
import { isApproximate, nameForFix } from '../../lib/geo/position';
import {
  addRecent,
  clearRecents,
  readRecents,
  type RecentPlace,
} from '../../lib/geo/recent';
import { useGeolocation } from '../../lib/geo/useGeolocation';
import { useCopy } from '../copy';
import { SEARCH_COPY } from './copy';
import type { Item, PlacePickMeta, SearchScope } from './types';

const deviceZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

export function usePlacePick(
  scope: SearchScope,
  onPick: (point: LocationPoint, meta: PlacePickMeta) => void,
) {
  const { s, lang } = useI18n();
  const t = useCopy(SEARCH_COPY);
  const { places } = usePlaces();
  const geo = useGeolocation();
  const any = scope === 'any';
  const [naming, setNaming] = useState(false);
  const [recents, setRecents] = useState<RecentPlace[]>(() =>
    readRecents(scope),
  );
  const [picks, setPicks] = useState<PlacePick[]>(() =>
    any ? readPicks() : [],
  );
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const locating = geo.status === 'locating' || naming;

  const deliver = (point: LocationPoint, meta: PlacePickMeta) => {
    if (meta.fromGps)
      rememberFix({ latitude: point.lat, longitude: point.lng });
    onPick(point, meta);
  };

  /** `query` is what was typed to find it, so the next search can put it higher. */
  const pick = async (item: Item, query: string) => {
    if (item.type === 'gps') {
      if (locating) return;
      const c = await geo.locate();
      if (!c || !alive.current) return;
      // Name the spot after the nearest locality instead of showing coordinates; "My location" only if that can't be found in time.
      setNaming(true);
      const here = await reverseLocality(c.latitude, c.longitude, {
        lang,
        timeoutMs: 2500,
      });
      if (!alive.current) return;
      setNaming(false);
      const approximate = isApproximate(c);
      const spot = here ? nameForFix(here, approximate) : null;
      const name = spot?.name ?? s('myLocation');
      deliver(
        { name, lat: c.latitude, lng: c.longitude },
        {
          fromSaved: false,
          isNew: !findDuplicatePlace(places, c),
          name,
          ...(spot?.area ? { area: spot.area } : {}),
          timeZone: deviceZone(),
          fromGps: true,
          ...(approximate ? { approximate } : {}),
        },
      );
      return;
    }
    const p = item.place;
    if (item.type === 'saved') {
      deliver(
        { name: p.name, lat: p.latitude, lng: p.longitude },
        {
          fromSaved: true,
          isNew: false,
          name: p.name,
          area: p.area,
          timeZone: p.timeZone,
          country: p.country,
          countryCode: p.countryCode,
        },
      );
      return;
    }
    const meta = {
      name: p.name,
      area: p.area,
      timeZone: p.timeZone,
      country: p.country,
      countryCode: p.countryCode,
      ...('category' in p && p.category ? { category: p.category } : {}),
    };
    setRecents(
      addRecent(scope, {
        id: item.type === 'result' ? String(p.id) : p.id,
        ...meta,
        area: p.area,
        latitude: p.latitude,
        longitude: p.longitude,
      }),
    );
    if (any)
      setPicks(
        recordPick(
          {
            id: String(p.id),
            ...meta,
            latitude: p.latitude,
            longitude: p.longitude,
          },
          query,
        ),
      );
    deliver(
      { name: p.name, lat: p.latitude, lng: p.longitude },
      { fromSaved: false, isNew: !findDuplicatePlace(places, p), ...meta },
    );
  };

  const label = naming
    ? t('gpsNaming')
    : geo.status === 'locating'
      ? s('locLocating')
      : s('locUseMine');
  const note =
    geo.status === 'insecure'
      ? t('gpsInsecure')
      : geo.status === 'denied'
        ? t('gpsDenied')
        : geo.status === 'unavailable'
          ? s('locUnavailable')
          : null;

  return {
    pick,
    picks,
    recents,
    forgetRecents: () => {
      clearRecents(scope);
      setRecents([]);
    },
    /** What the "use my location" row says. */
    gps: { locating, label, note },
  };
}
