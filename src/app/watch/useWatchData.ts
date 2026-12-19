import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { useAirQuality } from '../hooks/useAirQuality';
import { usePrefs, type DistanceUnit } from '../hooks/usePrefs';
import { usePlaces } from '../context/PlacesContext';
import type { AirReading, AirReadingState } from '../components/now/airReading';
import {
  WATCH_HANDOFF_EVENT,
  readWatchHandoff,
  type WatchHandoff,
} from './lib/handoff';
import {
  consumeTestAlert,
  WATCH_LINK_EVENT,
  writeWatchAck,
  writeWatchSeen,
} from './lib/watchLink';
import { clamp, comfortScore, type ActiveAlert, type AlertKind } from './data';

/* ── air ─────────────────────────────────────────────────────────────── */

export type WatchAirStatus =
  'loading' | 'modelled' | 'cached' | 'offline' | 'demo' | 'unavailable';

export interface WatchPollutant {
  id: string;
  label: string;
  /** null when the provider returned no value for this pollutant. */
  value: number | null;
  unit: string;
  /** Reference level used for the bar. */
  guide: number;
}

export interface WatchAir {
  aqi: number | null;
  status: WatchAirStatus;
  /** Short provenance label shown in chips. */
  statusLabel: string;
  pollutants: WatchPollutant[];
}

const STATUS_LABEL: Record<WatchAirStatus, string> = {
  loading: 'Loading',
  modelled: 'Modelled',
  cached: 'Cached',
  offline: 'Offline',
  demo: 'Demo',
  unavailable: 'No data',
};

const READING_STATE: Record<AirReadingState, WatchAirStatus> = {
  fresh: 'modelled',
  stale: 'cached',
  offline: 'offline',
  demo: 'demo',
};

/** Maps the shared air reading into what the watch faces need. Never invents a value. */
export function mapAir(reading: AirReading | null): WatchAir {
  if (!reading)
    return {
      aqi: null,
      status: 'loading',
      statusLabel: STATUS_LABEL.loading,
      pollutants: [],
    };
  const status =
    reading.aqi == null ? 'unavailable' : READING_STATE[reading.state];
  return {
    aqi: reading.aqi == null ? null : Math.round(reading.aqi),
    status,
    statusLabel: STATUS_LABEL[status],
    pollutants: reading.pollutants.map((p) => ({
      id: p.id,
      label: p.label,
      value: p.value != null && Number.isFinite(p.value) ? p.value : null,
      unit: p.unit,
      guide: p.guide,
    })),
  };
}

/** True when the number on screen is a fresh live model value that may trigger alerts. */
export const isLiveAir = (air: WatchAir) =>
  air.aqi != null && air.status === 'modelled';

/* ── routes (handoff from the phone) ─────────────────────────────────── */

export interface WatchRouteCard {
  id: string;
  name: string;
  minutes: number;
  km: number;
  /** Mean PM2.5 along the route in µg/m³; null when unrated. */
  pm25: number | null;
  sourceLabel: string;
  confidenceLabel: string;
  from: string;
  to: string;
  sentAt: string;
}

const SOURCE_LABEL: Record<WatchHandoff['sourceMix'], string> = {
  observed: 'Observed monitors',
  modelled: 'Modelled',
  mixed: 'Observed + modelled',
  unrated: 'Unrated',
};
const CONFIDENCE_LABEL: Record<WatchHandoff['confidence'], string> = {
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Low confidence',
  unrated: 'No rating',
};

/** Turns the phone's saved handoff into a watch card. An unrated route keeps pm25 null. */
export function mapHandoff(
  handoff: WatchHandoff | null,
): WatchRouteCard | null {
  if (!handoff) return null;
  const rated = handoff.pm25 != null && handoff.sourceMix !== 'unrated';
  return {
    id: handoff.routeId,
    name: handoff.name,
    minutes: handoff.durationMinutes,
    km: handoff.distanceKm,
    pm25: rated ? Math.round(handoff.pm25 as number) : null,
    sourceLabel: SOURCE_LABEL[handoff.sourceMix],
    confidenceLabel: CONFIDENCE_LABEL[handoff.confidence],
    from: handoff.origin.name,
    to: handoff.destination.name,
    sentAt: handoff.sentAt,
  };
}

/* ── sample vitals ───────────────────────────────────────────────────── */

export interface SampleVitals {
  breath: number;
  spo2: number;
  /** Null until a real AQI exists to blend in. */
  comfort: number | null;
}

/** Gentle deterministic drift so the sample tiles feel alive. Always labelled Sample in the UI. */
export function sampleVitalsAt(
  seconds: number,
  aqi: number | null,
): SampleVitals {
  const breath = clamp(Math.round(17 + 1.6 * Math.sin(seconds / 37)), 15, 19);
  const spo2 = clamp(
    Math.round(97.5 + 1.1 * Math.sin(seconds / 71 + 1.3)),
    96,
    99,
  );
  return {
    breath,
    spo2,
    comfort: aqi == null ? null : comfortScore(aqi, breath, spo2),
  };
}

/* ── alerts ──────────────────────────────────────────────────────────── */

/**
 * Picks the live alert for a change in modelled AQI.
 * - `aqi` when the value reaches the user's level, either on first reading or by crossing up.
 * - `clean` only when air improves into the Good band from a higher band.
 */
export function alertForAqi(
  prev: number | null,
  next: number | null,
  level: number,
): AlertKind | null {
  if (next == null) return null;
  const wasAbove = prev != null && prev >= level;
  if (next >= level && !wasAbove) return 'aqi';
  if (next <= 50 && prev != null && prev > 50) return 'clean';
  return null;
}

export function describeAlert(kind: AlertKind, aqi: number | null): string {
  if (kind === 'aqi' || kind === 'clean')
    return aqi == null ? '' : `AQI ${aqi}`;
  return '';
}

/** Fixed illustrative content for the studio's bell button. */
export const PREVIEW_ALERTS: Record<AlertKind, string> = {
  aqi: 'AQI 168',
  breath: '24 rpm',
  spo2: 'SpO₂ 92%',
  clean: 'AQI 38',
};

/* ── hook ────────────────────────────────────────────────────────────── */

export interface WatchData {
  air: WatchAir;
  placeName: string;
  sample: SampleVitals;
  route: WatchRouteCard | null;
  units: DistanceUnit;
  /** Latest live alert, until dismissed. */
  liveAlert: ActiveAlert | null;
  dismissLiveAlert: () => void;
}

function useHandoff(): WatchHandoff | null {
  const [handoff, setHandoff] = useState<WatchHandoff | null>(readWatchHandoff);
  useEffect(() => {
    const refresh = () => setHandoff(readWatchHandoff());
    window.addEventListener(WATCH_HANDOFF_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(WATCH_HANDOFF_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  return handoff;
}

/** Single source for the watch faces: modelled air for the active place, sample vitals, and the phone's route handoff. */
export function useWatchData(): WatchData {
  const reduced = !!useReducedMotion();
  const { activePlace } = usePlaces();
  const { reading } = useAirQuality(activePlace);
  const { prefs } = usePrefs();
  const handoff = useHandoff();

  const air = useMemo(() => mapAir(reading), [reading]);
  const route = useMemo(() => mapHandoff(handoff), [handoff]);

  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setSeconds((s) => s + 5), 5000);
    return () => window.clearInterval(id);
  }, [reduced]);
  const sample = useMemo(
    () => sampleVitalsAt(seconds, air.aqi),
    [seconds, air.aqi],
  );

  const [liveAlert, setLiveAlert] = useState<ActiveAlert | null>(null);
  const lastLiveAqi = useRef<{ place: string; aqi: number } | null>(null);
  const placeKey = activePlace.id;
  const liveAqi = isLiveAir(air) ? air.aqi : null;
  const { aqiAlerts, alertLevel } = prefs;

  useEffect(() => {
    if (liveAqi == null) return;
    const last = lastLiveAqi.current;
    const prev = last && last.place === placeKey ? last.aqi : null;
    lastLiveAqi.current = { place: placeKey, aqi: liveAqi };
    // The first reading for a place is a baseline: opening the preview never blocks it with an alert.
    if (prev === null) return;
    if (!aqiAlerts) return;
    const kind = alertForAqi(prev, liveAqi, alertLevel);
    if (kind)
      setLiveAlert({
        kind,
        origin: 'live',
        detail: describeAlert(kind, liveAqi),
      });
  }, [liveAqi, placeKey, aqiAlerts, alertLevel]);

  // Heartbeat so the phone can tell the preview is open.
  useEffect(() => {
    writeWatchSeen();
    const id = window.setInterval(() => writeWatchSeen(), 10_000);
    return () => window.clearInterval(id);
  }, []);

  // Acknowledge each handoff this preview has loaded.
  const handoffId = handoff?.routeId ?? null;
  const handoffSentAt = handoff?.sentAt ?? null;
  useEffect(() => {
    if (handoffId) writeWatchAck(handoffId);
  }, [handoffId, handoffSentAt]);

  // Test alerts sent from the phone, consumed once.
  useEffect(() => {
    const take = () => {
      const test = consumeTestAlert();
      if (!test) return;
      const aqi = Math.round(test.aqi);
      const kind = alertForAqi(null, aqi, 0) ?? 'aqi';
      setLiveAlert({ kind, origin: 'live', detail: describeAlert(kind, aqi) });
    };
    take();
    window.addEventListener('storage', take);
    window.addEventListener(WATCH_LINK_EVENT, take);
    return () => {
      window.removeEventListener('storage', take);
      window.removeEventListener(WATCH_LINK_EVENT, take);
    };
  }, []);

  const dismissLiveAlert = useCallback(() => setLiveAlert(null), []);

  return {
    air,
    placeName: activePlace.name,
    sample,
    route,
    units: prefs.units,
    liveAlert,
    dismissLiveAlert,
  };
}
