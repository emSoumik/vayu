/** Everything Today knows about the air at the active place: the reading, the station beside it, the hours of the day, and the hour being looked at. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePlaces } from '../../context/PlacesContext';
import { useAirQuality } from '../../hooks/useAirQuality';
import { useAirSeries } from '../../hooks/useAirSeries';
import { useDayTimeline } from '../../hooks/useDayTimeline';
import { useStation } from '../../hooks/useStation';
import { useI18n } from '../../i18n/useI18n';
import {
  buildSeriesView,
  type SeriesPoint,
  type SeriesRange,
} from '../../lib/air/airSeries';
import { isSameLocalDay, localHour } from '../../lib/air/time';
import { bandOf, placeLabel } from '../helpers';
import { areaName, provenanceOf } from '../lib/summary';
import type { Fresh } from './Freshness';
import { useMinute } from './day/useMinute';
import { stationLead } from './stationLead';

export function useTodayAir({
  active,
  onAqi,
}: {
  active: boolean;
  /** Told the number on screen, or null while there is none. */
  onAqi: (aqi: number | null) => void;
}) {
  const { s } = useI18n();
  const { activePlace } = usePlaces();
  const { id, name, latitude, longitude, area, timeZone } = activePlace;
  const location = useMemo(
    () => ({ id, name, latitude, longitude, timeZone }),
    [id, name, latitude, longitude, timeZone],
  );
  const air = useAirQuality(location);
  const stationState = useStation(location);
  const refreshStation = stationState.refresh;
  const refreshAir = air.refresh;
  const refreshAll = useCallback(() => {
    refreshAir();
    refreshStation();
  }, [refreshAir, refreshStation]);
  const day = useDayTimeline(location);
  const [scrub, setScrub] = useState<number | null>(null);
  // Another place always opens on Now, never on the hour last looked at.
  const [scrubPlace, setScrubPlace] = useState(id);
  if (scrubPlace !== id) {
    setScrubPlace(id);
    setScrub(null);
  }
  const [range, setRange] = useState<SeriesRange>('day');
  const seriesState = useAirSeries(location);
  const view = useMemo(
    () =>
      seriesState.status === 'available'
        ? buildSeriesView(seriesState.series, range, new Date())
        : null,
    [seriesState, range],
  );

  // useAirQuality keeps the previous place's result while the next loads: never show it as this place's.
  const loc = air.result?.reading.location;
  const sameSpot =
    !!loc &&
    Math.abs(loc.latitude - latitude) < 1e-6 &&
    Math.abs(loc.longitude - longitude) < 1e-6;
  const reading = sameSpot ? air.reading : null;
  // "Now" is the place's hour, not the device's (a Bengaluru phone looking at London).
  const minuteKey = useMinute(active);
  const nowHour = useMemo(
    () => localHour(minuteKey * 60_000, day.timeZone),
    [minuteKey, day.timeZone],
  );
  const devAqi = useMemo(() => {
    if (!import.meta.env.DEV) return null;
    const q = new URLSearchParams(window.location.search);
    const n = Number(q.get('aqi'));
    return q.has('aqi') && Number.isFinite(n) ? n : null;
  }, []);
  const kind = reading ? provenanceOf(reading) : 'modelled';
  // The official station leads only beside a live modelled reading, and never as a stand-in for demo, cached or offline data.
  const station = kind === 'modelled' && reading ? stationState.station : null;
  const stationNow = stationLead({
    station,
    lead: stationState.lead,
    model: reading?.aqi ?? null,
    live: !!reading && kind === 'modelled',
  });
  // One truth for "now": the dev override, the leading station, or the live model reading, not the timeline's current-hour slot.
  const nowAqi = devAqi ?? stationNow.aqi ?? reading?.aqi ?? null;
  const timeline = useMemo(() => {
    const tl = day.status === 'available' ? day.timeline : null;
    if (!tl || nowAqi == null) return tl;
    return {
      ...tl,
      slots: tl.slots.map((sl, i) =>
        i === nowHour ? { ...sl, aqi: Math.round(nowAqi) } : sl,
      ),
    };
  }, [day, nowAqi, nowHour]);
  const shown = scrub != null ? (timeline?.slots[scrub]?.aqi ?? null) : nowAqi;
  const live = !!reading || devAqi != null;
  useEffect(
    () => onAqi(live || scrub != null ? shown : null),
    [live, scrub, shown, onAqi],
  );
  const rd = air.result?.reading;
  const seriesZone =
    seriesState.status === 'available' ? seriesState.series.timeZone : null;
  const hasForecast = seriesState.status === 'available';
  const fresh: Fresh = useMemo(
    () => ({
      kind,
      fetchedAt: rd?.fetchedAt ?? null,
      readingAt: rd?.modelledAt ?? null,
      source: reading?.source ?? '',
      locationLabel: areaName(area, placeLabel(name, s)),
      timeZone: seriesZone,
      hasForecast,
      station: station
        ? {
            name: station.name,
            distanceKm: station.distanceKm,
            measuredAt: station.measuredAt,
            leading: stationNow.aqi != null,
            indiaAqi: station.indiaAqi,
          }
        : null,
      pmNow: reading?.pollutants.find((p) => p.id === 'pm25')?.value ?? null,
    }),
    [
      kind,
      rd?.fetchedAt,
      rd?.modelledAt,
      reading?.source,
      reading?.pollutants,
      area,
      name,
      s,
      seriesZone,
      hasForecast,
      station,
      stationNow.aqi,
    ],
  );
  const place = areaName(area, placeLabel(name, s));
  const band = shown != null ? bandOf(shown) : null;
  const select = useCallback(
    (h: number) => setScrub(h === nowHour ? null : h),
    [nowHour],
  );
  // Chart hold -> hero: only points that fall on the place's today drive the hero.
  const onScrubPoint = useCallback(
    (p: SeriesPoint | null) => {
      if (!p) return;
      if (!isSameLocalDay(p.t, Date.now(), day.timeZone)) return;
      const h = localHour(p.t, day.timeZone);
      setScrub(h === localHour(Date.now(), day.timeZone) ? null : h);
    },
    [day.timeZone],
  );
  const pols = reading?.pollutants ?? null;
  const activeSeries =
    seriesState.status === 'available' ? seriesState.series : null;
  return {
    id,
    place,
    timeZone: day.timeZone,
    loading: air.loading,
    refresh: refreshAll,
    reading,
    /** The number on screen comes from a real reading or the dev override. */
    live,
    kind,
    fresh,
    station,
    stationNow,
    devAqi,
    nowAqi,
    shown,
    band,
    pols,
    slots: timeline?.slots ?? null,
    seriesState,
    activeSeries,
    range,
    setRange,
    view,
    minuteKey,
    nowHour,
    /** The hour being looked at, or null for now. */
    scrub,
    setScrub,
    select,
    onScrubPoint,
  };
}

export type TodayAir = ReturnType<typeof useTodayAir>;
