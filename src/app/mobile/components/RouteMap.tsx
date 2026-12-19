import { Crosshair, LocateFixed, MapPin, RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FeatureCollection, LineString } from 'geojson';
import {
  Map,
  MapControls,
  MapDirections,
  MapGeoJSON,
  MapMarker,
  MapRoute,
  MarkerContent,
  MarkerLabel,
  MarkerTooltip,
  useMap,
  usePrefersReducedMotion,
} from '../../../components/ui/map';
import { SYS } from '../ui';
import type { RouteOption } from '../../lib/routes';
import {
  formatDistance,
  formatPm25,
  formatTravelTime,
} from '../../utils/routes';
import {
  loadAirMonitors,
  type AirMonitor,
  type AirMonitorsLoadResult,
} from '../../lib/air/monitors';

export interface MapPoint {
  latitude: number;
  longitude: number;
}

/** Extra px kept clear when framing the routes (for controls drawn over the map). */
export interface FitInsets {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface RouteMapProps {
  /** Route geometry is MapLibre/GeoJSON order: [longitude, latitude]. */
  routes: readonly RouteOption[];
  selectedRoute: string;
  onSelectRoute: (id: string) => void;
  /** Adds a "Use my location" control when provided. */
  onLocate?: () => void;
  /** Show the full route picker on the map (large map layouts). */
  showDirections?: boolean;
  originLabel?: string;
  destinationLabel?: string;
  /** Request endpoints. Used for markers and framing before/without routes. */
  origin?: MapPoint;
  destination?: MapPoint;
  /** While true, the next map tap is reported through onPick. */
  pickingMode?: boolean;
  onPick?: (latitude: number, longitude: number) => void;
  /** Optional translated text. English is the default for every entry. */
  labels?: Partial<RouteMapLabels>;
  /** Hides the observed-monitor panel (variants that present monitors elsewhere). */
  hideMonitorPanel?: boolean;
  /** Overrides the line hue; return undefined to keep the role colour. */
  lineColor?: (route: RouteOption, selected: boolean) => string | undefined;
  /** Overrides a segment hue; return undefined to keep the relative-rating colour. */
  segmentColor?: (
    rating: SegmentFeatureProperties['rating'],
    estimatedPm25: number | null,
  ) => string | undefined;
  /** Map-data segment ids of the selected route to emphasise: they get a thicker line, the rest are dimmed, and the map frames them. */
  focusSegmentIds?: readonly string[] | null;
  /** Extra px kept clear when framing the routes. */
  fitInsets?: FitInsets;
}

export interface RouteMapLabels {
  mapActions: string;
  fit: string;
  locate: string;
  unavailable: string;
  tapToSet: string;
  from: string;
  to: string;
}

type MonitorState =
  | { kind: 'loading' }
  | { kind: 'available'; monitors: AirMonitor[]; fetchedAt: string }
  | { kind: 'empty'; fetchedAt: string }
  | { kind: 'error'; message: string };

type RouteVisualRole = RouteOption['visualRole'];

type SegmentFeatureProperties = {
  id: string;
  rating: 'lowest' | 'moderate' | 'higher' | 'unrated';
  color: string;
  estimatedPm25: number | null;
  sourceMix: string;
  observedSampleCount: number;
  modelledSampleCount: number;
  unratedSampleCount: number;
  validAt: string;
};

const DEFAULT_CENTER: [number, number] = [77.5946, 12.9716];
const CASING = '#FFFFFF';

/** Slate for "no rating": deliberately not a pollution hue. */
const SLATE = '#6E7191';

/** Route roles: cleanest = neem, fastest = neel, direct = kesar, standard = jamun, unrated = slate. */
const routeColors: Record<RouteVisualRole, string> = {
  cleanest: SYS.green,
  fastest: SYS.blue,
  direct: SYS.orange,
  standard: SYS.purple,
  unrated: SLATE,
};

/** Segment bands, relative to the other returned routes (not an AQI category). */
const segmentColors: Record<SegmentFeatureProperties['rating'], string> = {
  lowest: SYS.green,
  moderate: SYS.yellow,
  higher: SYS.red,
  unrated: SLATE,
};

const segmentLegend: {
  rating: SegmentFeatureProperties['rating'];
  label: string;
}[] = [
  { rating: 'lowest', label: 'Lower' },
  { rating: 'moderate', label: 'Middle' },
  { rating: 'higher', label: 'Higher' },
  { rating: 'unrated', label: 'Unrated' },
];

function routeSegmentFeatures(
  route: RouteOption | undefined,
  segmentColor?: RouteMapProps['segmentColor'],
): FeatureCollection<LineString, SegmentFeatureProperties> | null {
  if (!route?.mapData?.segments.length) return null;
  return {
    type: 'FeatureCollection',
    features: route.mapData.segments.map((segment) => ({
      type: 'Feature',
      id: segment.id,
      geometry: {
        type: 'LineString',
        coordinates: segment.geometry.coordinates.map((coordinate) => [
          coordinate[0],
          coordinate[1],
        ]),
      },
      properties: {
        id: segment.id,
        rating: segment.rating,
        color:
          segmentColor?.(segment.rating, segment.summary.estimatedPm25) ??
          segmentColors[segment.rating],
        estimatedPm25: segment.summary.estimatedPm25,
        sourceMix: segment.summary.sourceMix,
        observedSampleCount: segment.summary.observedSampleCount,
        modelledSampleCount: segment.summary.modelledSampleCount,
        unratedSampleCount: segment.summary.unratedSampleCount,
        validAt: segment.summary.validAt ?? '',
      },
    })),
  };
}

function routeColor(route: Pick<RouteOption, 'visualRole'>): string {
  return routeColors[route.visualRole];
}

function routeBadge(route: RouteOption): string {
  if (route.pollution.pm25 === null || route.visualRole === 'unrated')
    return 'UNRATED';
  if (route.visualRole === 'cleanest' || route.flags.cleanest)
    return 'LOWEST PM2.5';
  if (route.visualRole === 'fastest' || route.flags.fastest) return 'FASTEST';
  if (route.visualRole === 'direct' || route.flags.direct) return 'DIRECT';
  return 'ALTERNATE';
}

function routeStroke(
  route: Pick<RouteOption, 'visualRole'>,
  selected: boolean,
) {
  return {
    casingWidth: selected ? 10 : 7,
    routeWidth: selected ? 7 : 4,
    opacity: selected ? 1 : 0.72,
    dashArray:
      route.visualRole === 'unrated' ? ([2, 2] as [number, number]) : undefined,
  };
}

function boundsForPoints(points: readonly (readonly [number, number])[]) {
  if (!points.length) return undefined;
  const longitudes = points.map(([longitude]) => longitude);
  const latitudes = points.map(([, latitude]) => latitude);
  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ] as [[number, number], [number, number]];
}

function monitorFreshness(monitor: AirMonitor): string {
  const timestamp = monitor.measuredAt ?? monitor.fetchedAt;
  const parsed = new Date(timestamp);
  const label = Number.isNaN(parsed.getTime())
    ? 'time unavailable'
    : parsed.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
  return `${monitor.stale ? 'Last known' : 'Observed'} ${label}`;
}

function monitorSummary(monitor: AirMonitor): string {
  return Object.entries(monitor.pollutants)
    .slice(0, 3)
    .map(
      ([id, value]) =>
        `${id.toUpperCase()} ${value.concentration} ${value.unit}`,
    )
    .join(' · ');
}

function resultToState(result: AirMonitorsLoadResult): MonitorState {
  if (result.status === 'available')
    return {
      kind: 'available',
      monitors: result.monitors,
      fetchedAt: result.fetchedAt,
    };
  if (result.status === 'empty')
    return { kind: 'empty', fetchedAt: result.fetchedAt };
  return { kind: 'error', message: result.message };
}

/** Frames the routes (or the chosen endpoints) once the style is ready. Instant under reduced motion. */
function FitControl({
  points,
  insets,
  onLocate,
  labels,
}: {
  points: readonly (readonly [number, number])[];
  insets?: FitInsets;
  onLocate?: () => void;
  labels?: Partial<RouteMapLabels>;
}) {
  const { map, isLoaded } = useMap();
  const prefersReducedMotion = usePrefersReducedMotion();
  const fit = useCallback(() => {
    const bounds = boundsForPoints(points);
    if (!bounds || !map) return;
    const height = map.getContainer?.()?.clientHeight || 250;
    const pad = Math.max(24, Math.min(56, Math.round(height * 0.16)));
    map.fitBounds(bounds, {
      padding: {
        top: pad + 24 + (insets?.top ?? 0),
        right: pad + (insets?.right ?? 0),
        bottom: pad + 12 + (insets?.bottom ?? 0),
        left: pad + (insets?.left ?? 0),
      },
      maxZoom: 15,
      duration: prefersReducedMotion ? 0 : 450,
    });
  }, [map, points, insets, prefersReducedMotion]);

  useEffect(() => {
    if (isLoaded) fit();
  }, [fit, isLoaded]);

  // The map container can change size after the first fit (a bottom sheet growing or shrinking); frame again once it settles.
  useEffect(() => {
    const container = map?.getContainer?.();
    if (!isLoaded || !(container instanceof Element) || typeof ResizeObserver === 'undefined') return;
    let timer: number | undefined;
    let lastHeight = container.clientHeight;
    const observer = new ResizeObserver(() => {
      if (Math.abs(container.clientHeight - lastHeight) < 2) return;
      lastHeight = container.clientHeight;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        map?.resize();
        fit();
      }, 160);
    });
    observer.observe(container);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [map, isLoaded, fit]);

  return (
    <div
      className="vayu-map-actions"
      role="group"
      aria-label={labels?.mapActions ?? 'Route map actions'}
    >
      <button
        type="button"
        className="vayu-map-btn"
        aria-label={labels?.fit ?? 'Fit routes in map'}
        onClick={fit}
      >
        <RotateCcw size={18} aria-hidden="true" />
      </button>
      {onLocate && (
        <button
          type="button"
          className="vayu-map-btn"
          aria-label={labels?.locate ?? 'Use my location'}
          onClick={onLocate}
        >
          <LocateFixed size={19} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Reports one map tap while picking mode is on, and shows a crosshair cursor. */
function PickLayer({
  active,
  onPick,
}: {
  active: boolean;
  onPick?: (latitude: number, longitude: number) => void;
}) {
  const { map, isLoaded } = useMap();
  useEffect(() => {
    if (!active || !map || !isLoaded || !onPick) return;
    const handler = (event: { lngLat: { lat: number; lng: number } }) =>
      onPick(event.lngLat.lat, event.lngLat.lng);
    map.on('click', handler);
    return () => void map.off('click', handler);
  }, [active, map, isLoaded, onPick]);
  return null;
}

/** MapLibre street map with real road geometry, per-segment evidence and observed monitor markers. */
export function RouteMap({
  routes,
  selectedRoute,
  onSelectRoute,
  onLocate,
  showDirections = false,
  originLabel,
  destinationLabel,
  origin,
  destination,
  pickingMode = false,
  onPick,
  labels,
  hideMonitorPanel = false,
  lineColor,
  segmentColor,
  focusSegmentIds,
  fitInsets,
}: RouteMapProps) {
  const [monitorState, setMonitorState] = useState<MonitorState>({
    kind: 'loading',
  });
  const [selectedMonitorId, setSelectedMonitorId] = useState<string | null>(
    null,
  );
  const [isMonitorPanelOpen, setIsMonitorPanelOpen] = useState(false);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(
    null,
  );
  const [mapDataFreshnessTick, refreshMapDataFreshness] = useState(0);

  const selected =
    routes.find((route) => route.id === selectedRoute) ?? routes[0];
  const firstPoint = routes[0]?.geometry[0];
  const centerLng = origin?.longitude ?? firstPoint?.[0] ?? DEFAULT_CENTER[0];
  const centerLat = origin?.latitude ?? firstPoint?.[1] ?? DEFAULT_CENTER[1];
  const center = useMemo<[number, number]>(
    () => [centerLng, centerLat],
    [centerLng, centerLat],
  );

  const originPoint = useMemo<[number, number] | undefined>(() => {
    if (origin) return [origin.longitude, origin.latitude];
    const first = selected?.geometry[0];
    return first ? [first[0], first[1]] : undefined;
  }, [origin, selected]);
  const destinationPoint = useMemo<[number, number] | undefined>(() => {
    if (destination) return [destination.longitude, destination.latitude];
    const last = selected?.geometry.at(-1);
    return last ? [last[0], last[1]] : undefined;
  }, [destination, selected]);

  const focusKey = focusSegmentIds?.join('|') ?? '';
  const focusedSegments = useMemo(() => {
    const ids = new Set(focusKey ? focusKey.split('|') : []);
    const data = selected?.mapData;
    if (!ids.size || !data) return [];
    return data.segments.filter((segment) => ids.has(segment.id));
  }, [focusKey, selected?.mapData]);
  const focusIds = useMemo(
    () => focusedSegments.map((segment) => segment.id),
    [focusedSegments],
  );

  const framePoints = useMemo(() => {
    if (focusedSegments.length)
      return focusedSegments.flatMap((segment) =>
        segment.geometry.coordinates.map((c) => [c[0], c[1]] as [number, number]),
      );
    const points: [number, number][] = routes.flatMap((route) =>
      route.geometry.map((c) => [c[0], c[1]] as [number, number]),
    );
    if (originPoint) points.push(originPoint);
    if (destinationPoint) points.push(destinationPoint);
    return points;
  }, [routes, originPoint, destinationPoint, focusedSegments]);

  const focusPaint = useMemo(() => {
    if (!focusIds.length) return null;
    const hit = ['in', ['get', 'id'], ['literal', focusIds]];
    const pick = (on: number, off: number) => ['case', hit, on, off];
    return {
      underlay: {
        'line-color': CASING,
        'line-width': pick(14, 8),
        'line-opacity': pick(0.98, 0.35),
      },
      line: {
        'line-color': ['get', 'color'],
        'line-width': pick(10, 5),
        'line-opacity': pick(1, 0.35),
      },
    };
  }, [focusIds]);

  const selectedMapData =
    selected?.mapData && Date.parse(selected.mapData.expiresAt) > Date.now()
      ? selected.mapData
      : undefined;
  const selectedSegmentData = useMemo(
    () =>
      selectedMapData && selected
        ? routeSegmentFeatures(
            { ...selected, mapData: selectedMapData },
            segmentColor,
          )
        : null,
    [selected, selectedMapData, segmentColor],
  );
  const selectedSegment = selectedMapData?.segments.find(
    (segment) => segment.id === selectedSegmentId,
  );
  const directionOptions = useMemo(
    () =>
      routes.map((route) => ({
        id: route.id,
        label: route.name,
        description: `${formatTravelTime(route.durationMinutes)} · ${formatDistance(route.distanceKm)}`,
        meta: formatPm25(route.pollution.pm25),
        badge: routeBadge(route),
        accentColor:
          lineColor?.(route, route.id === selectedRoute) ?? routeColor(route),
      })),
    [routes, lineColor, selectedRoute],
  );
  const selectedMonitor =
    monitorState.kind === 'available'
      ? (monitorState.monitors.find(
          (monitor) => monitor.id === selectedMonitorId,
        ) ?? monitorState.monitors[0])
      : undefined;

  useEffect(() => {
    const controller = new AbortController();
    setMonitorState({ kind: 'loading' });
    setSelectedMonitorId(null);
    void loadAirMonitors({
      latitude: centerLat,
      longitude: centerLng,
      radiusKm: 15,
      signal: controller.signal,
    }).then((result) => {
      if (!controller.signal.aborted) setMonitorState(resultToState(result));
    });
    return () => controller.abort();
  }, [centerLat, centerLng]);

  useEffect(() => setSelectedSegmentId(null), [selected?.id]);

  useEffect(() => {
    if (!selected?.mapData) return;
    const remaining = Date.parse(selected.mapData.expiresAt) - Date.now();
    if (remaining <= 0) return;
    const timeout = window.setTimeout(
      () => refreshMapDataFreshness((value) => value + 1),
      Math.min(remaining + 20, 2_147_000_000),
    );
    return () => window.clearTimeout(timeout);
  }, [mapDataFreshnessTick, selected?.mapData]);

  return (
    <section
      aria-label="Route map"
      data-map-data-version={selectedMapData?.schemaVersion}
      data-map-algorithm-version={selectedMapData?.algorithmVersion}
      className={`vayu-map${pickingMode ? ' vayu-map--picking' : ''}`}
    >
      <Map
        className="vayu-route-map"
        theme="light"
        center={center}
        zoom={13}
        minZoom={3}
        maxZoom={19}
        attributionControl={{ compact: true }}
        fallback={
          <div role="alert" className="vayu-map-fallback">
            <div>
              <p style={{ fontWeight: 600 }}>{labels?.unavailable ?? 'Map unavailable'}</p>
              <p style={{ fontSize: 14, color: 'var(--vmap-label-2)' }}>
                Route choices and trip details are still available below.
              </p>
            </div>
            {onLocate && (
              <button
                type="button"
                className="vayu-map-btn"
                style={{ width: 'fit-content', padding: '0 16px' }}
                onClick={onLocate}
              >
                Use my location
              </button>
            )}
          </div>
        }
      >
        {routes.map((route) => {
          const selectedRouteLine = route.id === selectedRoute;
          const stroke = routeStroke(route, selectedRouteLine);
          const color =
            lineColor?.(route, selectedRouteLine) ?? routeColor(route);
          if (selectedRouteLine && selectedSegmentData) return null;
          return (
            <span
              key={route.id}
              data-route-id={route.id}
              data-route-color={color}
            >
              <MapRoute
                id={`${route.id}-casing`}
                coordinates={route.geometry}
                color={CASING}
                width={stroke.casingWidth}
                opacity={selectedRouteLine ? 0.98 : 0.8}
                interactive={false}
              />
              <MapRoute
                id={`${route.id}-line`}
                coordinates={route.geometry}
                color={color}
                width={stroke.routeWidth}
                opacity={stroke.opacity}
                dashArray={stroke.dashArray}
                onClick={() => onSelectRoute(route.id)}
              />
            </span>
          );
        })}
        {selectedSegmentData && selected && (
          <MapGeoJSON<SegmentFeatureProperties>
            id={`route-segments-${selected.id}`}
            data={selectedSegmentData}
            promoteId="id"
            fillPaint={false}
            lineUnderlayPaint={
              (focusPaint?.underlay as never) ?? {
                'line-color': CASING,
                'line-width': 10,
                'line-opacity': 0.98,
              }
            }
            linePaint={
              (focusPaint?.line as never) ?? {
                'line-color': ['get', 'color'],
                'line-width': 7,
                'line-opacity': 1,
              }
            }
            interactive
            onClick={({ feature }) =>
              setSelectedSegmentId(String(feature.properties.id))
            }
          />
        )}
        {originPoint && (
          <MapMarker longitude={originPoint[0]} latitude={originPoint[1]}>
            <MarkerContent className="vayu-route-endpoint vayu-route-endpoint--origin">
              <span role="img" aria-label="Route origin">
                A
              </span>
            </MarkerContent>
            <MarkerTooltip>
              {originLabel ? `${labels?.from ?? 'From'} ${originLabel}` : 'Route origin'}
            </MarkerTooltip>
          </MapMarker>
        )}
        {destinationPoint && (
          <MapMarker
            longitude={destinationPoint[0]}
            latitude={destinationPoint[1]}
          >
            <MarkerContent className="vayu-route-endpoint vayu-route-endpoint--destination">
              <span role="img" aria-label="Route destination">
                B
              </span>
            </MarkerContent>
            <MarkerTooltip>
              {destinationLabel
                ? `${labels?.to ?? 'To'} ${destinationLabel}`
                : 'Route destination'}
            </MarkerTooltip>
          </MapMarker>
        )}
        {monitorState.kind === 'available' &&
          monitorState.monitors.map((monitor) => (
            <MapMarker
              key={monitor.id}
              longitude={monitor.longitude}
              latitude={monitor.latitude}
              onClick={() => setSelectedMonitorId(monitor.id)}
            >
              <MarkerContent className="vayu-observed-monitor-marker">
                <span
                  role="img"
                  aria-label={`${monitor.name}, observed monitor`}
                >
                  ●
                </span>
              </MarkerContent>
              <MarkerLabel>{monitor.name}</MarkerLabel>
              <MarkerTooltip>{`${monitor.name}: ${monitorSummary(monitor) || 'measurement available'}`}</MarkerTooltip>
            </MapMarker>
          ))}
        <MapControls
          position="top-right"
          showZoom
          showCompass={false}
          showLocate={false}
        />
        <FitControl points={framePoints} insets={fitInsets} onLocate={onLocate} labels={labels} />
        <PickLayer active={pickingMode} onPick={onPick} />
      </Map>

      {pickingMode && (
        <div className="vayu-pick-banner" role="status">
          <MapPin size={17} aria-hidden="true" color={SYS.blue} />
          <span>{labels?.tapToSet ?? 'Tap the map to set the point'}</span>
        </div>
      )}

      {selectedSegmentData && !pickingMode && (
        <div
          className="vayu-map-legend"
          role="group"
          aria-label="Segment colours, relative to the other routes"
        >
          {segmentLegend.map((item) => (
            <span key={item.rating}>
              <i
                style={{ background: segmentColors[item.rating] }}
                aria-hidden="true"
              />
              {item.label}
            </span>
          ))}
        </div>
      )}

      {showDirections && directionOptions.length > 0 && (
        <MapDirections
          title="Choose a road route"
          description={
            selectedMapData
              ? 'Segments: green lower · yellow middle · red higher · grey unrated.'
              : undefined
          }
          footer={
            selectedMapData ? (
              <details>
                <summary className="cursor-pointer text-xs font-bold">
                  Inspect {selectedMapData.segments.length} road segments
                </summary>
                <div
                  className="mt-2 grid max-h-28 grid-cols-2 gap-1 overflow-y-auto"
                  aria-label="Road segment evidence"
                >
                  {selectedMapData.segments.map((segment, index) => (
                    <button
                      key={segment.id}
                      type="button"
                      aria-pressed={selectedSegmentId === segment.id}
                      className="min-h-11 rounded-lg border border-[#dfe5dc] px-2 text-left text-[11px] font-bold"
                      onClick={() => setSelectedSegmentId(segment.id)}
                    >
                      Segment {index + 1}: {segment.rating}
                    </button>
                  ))}
                </div>
              </details>
            ) : selected?.mapData ? (
              <p role="status" className="text-xs text-[#66736d]">
                Segment estimates expired. Refresh routes for current data.
              </p>
            ) : undefined
          }
          origin={originLabel}
          destination={destinationLabel}
          options={directionOptions}
          selectedId={selected?.id ?? null}
          onSelect={onSelectRoute}
          ariaLabel="Route choices on map"
          className="!top-[4.75rem] !z-[1200]"
        />
      )}

      {selectedSegment && (
        <aside
          className="vayu-segment-card"
          aria-label="Selected road segment data"
          aria-live="polite"
        >
          <div className="vayu-segment-card__head">
            <strong style={{ fontSize: 15 }}>
              Road segment: {selectedSegment.rating}
            </strong>
            <button
              type="button"
              className="vayu-segment-card__close"
              aria-label="Close road segment details"
              onClick={() => setSelectedSegmentId(null)}
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <p>
            {formatPm25(selectedSegment.summary.estimatedPm25)} ·{' '}
            {selectedSegment.summary.sourceMix} evidence
          </p>
          <p>
            {selectedSegment.summary.observedSampleCount} observed ·{' '}
            {selectedSegment.summary.modelledSampleCount} modelled ·{' '}
            {selectedSegment.summary.unratedSampleCount} unrated samples
          </p>
          <p>
            Relative route segment estimate. Not a street-level measurement.
          </p>
        </aside>
      )}

      {!hideMonitorPanel && !pickingMode && !selectedSegment && (
        <aside
          className={`vayu-monitor-panel ${isMonitorPanelOpen ? 'is-open' : ''}`}
          aria-label="Observed monitor details"
        >
          <button
            type="button"
            className="vayu-monitor-panel__toggle"
            aria-expanded={isMonitorPanelOpen}
            onClick={() => setIsMonitorPanelOpen((open) => !open)}
          >
            <Crosshair size={16} aria-hidden="true" />
            <span>Observed monitors</span>
          </button>
          <div className="vayu-monitor-panel__body">
            <p className="vayu-monitor-panel__source">
              Routes use road geometry. Dots are observed physical monitors, not
              model points.
            </p>
            {monitorState.kind === 'loading' && (
              <p role="status">Loading nearby observed monitors…</p>
            )}
            {monitorState.kind === 'empty' && (
              <p role="status">
                No observed monitors were returned within 15 km.
              </p>
            )}
            {monitorState.kind === 'error' && (
              <p role="alert">
                Observed monitor data is unavailable: {monitorState.message}
              </p>
            )}
            {selectedMonitor && (
              <>
                <div className="vayu-monitor-selection" aria-live="polite">
                  <strong>{selectedMonitor.name}</strong>
                  <span>
                    {selectedMonitor.provider} ·{' '}
                    {monitorFreshness(selectedMonitor)}
                  </span>
                  <span>
                    {monitorSummary(selectedMonitor) || 'Measurement available'}
                  </span>
                </div>
                <div
                  className="vayu-monitor-list"
                  aria-label="Observed monitor list"
                >
                  {monitorState.kind === 'available' &&
                    monitorState.monitors.map((monitor) => (
                      <button
                        key={monitor.id}
                        type="button"
                        aria-pressed={selectedMonitor.id === monitor.id}
                        onClick={() => setSelectedMonitorId(monitor.id)}
                      >
                        <span>{monitor.name}</span>
                        <small>
                          {monitor.provider} ·{' '}
                          {monitorSummary(monitor) || 'measurement available'}
                        </small>
                      </button>
                    ))}
                </div>
              </>
            )}
          </div>
        </aside>
      )}
    </section>
  );
}
