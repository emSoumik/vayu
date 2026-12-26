/** The route map, ride-app style (MapLibre; loaded lazily by AirMap, which draws a placeholder until this is ready). Muted basemap; the selected route drawn thick with a white casing and coloured by the air along each stretch; alternatives thin and grey (tap to pick); dot and square endpoints. Layers are added once in a fixed order and only their data and paint change. The map opens already framed on the trip, so it never flies in. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FeatureCollection, LineString } from 'geojson';
import type {
  GeoJSONSource,
  LineLayerSpecification,
  Map as MLMap,
  MapLayerMouseEvent,
} from 'maplibre-gl';
import {
  Map,
  MapMarker,
  MarkerContent,
  useMap,
  usePrefersReducedMotion,
} from '../../../components/ui/map';
import type { RouteOption } from '../../lib/routes';
import { NOISE_LAYER } from '../../lib/basemap';
import { useBasemap } from '../../hooks/useBasemap';
import { bandHue } from './colors';
import { COLORS } from '../theme';
import { bandOf, type Band } from './stretches';
import { pastel } from './words';
import {
  FIT_MAX_ZOOM,
  boundsOf,
  fitPadding,
  type Pad as MapPad,
} from './mapFit';

type LineProps = { id: string; color: string; dim: string };
type Lines = FeatureCollection<LineString, LineProps>;

const EMPTY: Lines = { type: 'FeatureCollection', features: [] };
const ALT = '#A3AABA';
const CASING = '#FFFFFF';
const SRC = {
  alt: 'rt-alt',
  sel: 'rt-sel',
  focus: 'rt-focus',
} as const;
/** Bottom to top. The grey alternatives always sit under the selected route, whatever order routes arrive in. */
const LAYERS: { id: string; source: string; paint: Record<string, unknown> }[] =
  [
    {
      id: 'rt-alt-hit',
      source: SRC.alt,
      paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 24 },
    },
    {
      id: 'rt-alt-casing',
      source: SRC.alt,
      paint: { 'line-color': CASING, 'line-width': 7 },
    },
    {
      id: 'rt-alt-line',
      source: SRC.alt,
      paint: { 'line-color': ALT, 'line-width': 4 },
    },
    {
      id: 'rt-sel-casing',
      source: SRC.sel,
      paint: { 'line-color': CASING, 'line-width': 10 },
    },
    {
      id: 'rt-sel-line',
      source: SRC.sel,
      paint: { 'line-color': ['get', 'color'], 'line-width': 6 },
    },
    {
      id: 'rt-focus-casing',
      source: SRC.focus,
      paint: { 'line-color': CASING, 'line-width': 13 },
    },
    {
      id: 'rt-focus-line',
      source: SRC.focus,
      paint: { 'line-color': ['get', 'color'], 'line-width': 8 },
    },
  ];

const lineOf = (
  id: string,
  coords: readonly (readonly [number, number])[],
  band: Band,
): Lines['features'][number] => {
  const color = bandHue(band);
  return {
    type: 'Feature',
    properties: { id, color, dim: pastel(color, 0.62) },
    geometry: {
      type: 'LineString',
      coordinates: coords.map((c) => [c[0], c[1]]),
    },
  };
};

/** Selected route as one feature per map-data segment (its own band), or the whole line in the route's band when there is no fresh per-segment data. */
function selectedLines(route: RouteOption | undefined, now: number): Lines {
  if (!route) return EMPTY;
  const data = route.mapData;
  if (data && data.segments.length && Date.parse(data.expiresAt) > now) {
    return {
      type: 'FeatureCollection',
      features: data.segments.map((sg) =>
        lineOf(
          sg.id,
          sg.geometry.coordinates as [number, number][],
          bandOf(sg.summary.estimatedPm25),
        ),
      ),
    };
  }
  return {
    type: 'FeatureCollection',
    features: [lineOf(route.id, route.geometry, bandOf(route.pollution.pm25))],
  };
}

function setData(map: MLMap, id: string, data: Lines) {
  (map.getSource(id) as GeoJSONSource | undefined)?.setData(data);
}

function RouteLayers({
  alt,
  sel,
  focus,
  dimmed,
  onPickAlt,
}: {
  alt: Lines;
  sel: Lines;
  focus: Lines;
  dimmed: boolean;
  onPickAlt: (id: string) => void;
}) {
  const { map, isLoaded } = useMap();
  const pick = useRef(onPickAlt);
  pick.current = onPickAlt;

  useEffect(() => {
    if (!map || !isLoaded) return;
    for (const layer of map.getStyle().layers ?? []) {
      if (NOISE_LAYER.test(layer.id) && layer.type !== 'fill')
        map.setLayoutProperty(layer.id, 'visibility', 'none');
    }
    for (const id of Object.values(SRC))
      if (!map.getSource(id))
        map.addSource(id, { type: 'geojson', data: EMPTY });
    for (const l of LAYERS) {
      if (map.getLayer(l.id)) continue;
      map.addLayer({
        id: l.id,
        type: 'line',
        source: l.source,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: l.paint,
      } as LineLayerSpecification);
    }
    const click = (e: MapLayerMouseEvent) => {
      // Routes share their first and last roads: a tap on the selected line keeps the selection.
      if (
        map.queryRenderedFeatures(e.point, { layers: ['rt-sel-casing'] }).length
      )
        return;
      const id = e.features?.[0]?.properties?.id;
      if (typeof id === 'string') pick.current(id);
    };
    const enter = () => {
      map.getCanvas().style.cursor = 'pointer';
    };
    const leave = () => {
      map.getCanvas().style.cursor = '';
    };
    map.on('click', 'rt-alt-hit', click);
    map.on('mouseenter', 'rt-alt-hit', enter);
    map.on('mouseleave', 'rt-alt-hit', leave);
    return () => {
      map.off('click', 'rt-alt-hit', click);
      map.off('mouseenter', 'rt-alt-hit', enter);
      map.off('mouseleave', 'rt-alt-hit', leave);
      try {
        for (const l of [...LAYERS].reverse())
          if (map.getLayer(l.id)) map.removeLayer(l.id);
        for (const id of Object.values(SRC))
          if (map.getSource(id)) map.removeSource(id);
      } catch {
        /* the map may already be gone */
      }
    };
  }, [map, isLoaded]);

  useEffect(() => {
    if (map && isLoaded) setData(map, SRC.alt, alt);
  }, [map, isLoaded, alt]);
  useEffect(() => {
    if (map && isLoaded) setData(map, SRC.sel, sel);
  }, [map, isLoaded, sel]);
  useEffect(() => {
    if (map && isLoaded) setData(map, SRC.focus, focus);
  }, [map, isLoaded, focus]);
  useEffect(() => {
    if (!map || !isLoaded || !map.getLayer('rt-sel-line')) return;
    // Dim with a lighter opaque hue, not opacity: translucent round caps would bead at every joint.
    map.setPaintProperty('rt-sel-line', 'line-color', [
      'get',
      dimmed ? 'dim' : 'color',
    ]);
  }, [map, isLoaded, dimmed]);
  return null;
}

/** Frames `points` inside the padding. Runs when `fitKey` changes (a new trip, a focused stretch, a settled sheet), never mid-drag. */
function Framer({
  points,
  pad,
  fitKey,
  onReady,
}: {
  points: readonly (readonly [number, number])[];
  pad: MapPad;
  fitKey: string;
  onReady: (fit: () => void) => void;
}) {
  const { map, isLoaded } = useMap();
  const reduce = usePrefersReducedMotion();
  const latest = useRef({ points, pad });
  latest.current = { points, pad };
  const first = useRef(true);
  const fit = useCallback(
    (instant = false) => {
      const { points: pts, pad: p } = latest.current;
      const b = boundsOf(pts);
      if (!map || !b) return;
      map.fitBounds(b, {
        padding: fitPadding(p, map.getContainer().clientHeight),
        maxZoom: FIT_MAX_ZOOM,
        duration: reduce || instant ? 0 : 520,
      });
    },
    [map, reduce],
  );
  useEffect(() => {
    if (!isLoaded) return;
    // The first frame matches the placeholder exactly; later trips glide.
    fit(first.current);
    first.current = false;
  }, [isLoaded, fitKey, fit]);
  useEffect(() => {
    onReady(() => fit());
  }, [fit, onReady]);
  return null;
}

/** Tells AirMap the basemap is drawn: the first `idle` after load (or a short cap), once. */
function LoadSignal({ onLoaded }: { onLoaded: () => void }) {
  const { map, isLoaded } = useMap();
  const done = useRef(onLoaded);
  done.current = onLoaded;
  useEffect(() => {
    if (!map || !isLoaded) return;
    let fired = false;
    const fire = () => {
      if (fired) return;
      fired = true;
      done.current();
    };
    const cap = window.setTimeout(fire, 1500);
    map.once('idle', fire);
    return () => {
      window.clearTimeout(cap);
      map.off('idle', fire);
    };
  }, [map, isLoaded]);
  return null;
}

type Spot = readonly [number, number];
const gap = (a: Spot, b: Spot) =>
  Math.hypot((a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180), a[1] - b[1]);

/** Where each route's time tag sits: on its own road where it has one, and clear of the other tags and both ends of the trip. */
function tagSpots(routes: readonly RouteOption[]): (Spot | null)[] {
  const taken: Spot[] = [];
  const first = routes[0]?.geometry;
  if (first?.length) taken.push(first[0], first[first.length - 1]);
  return routes.map((route) => {
    const line = route.geometry;
    const others = routes.filter((r) => r !== route);
    let best: Spot | null = null;
    let top = -1;
    for (let i = 0; i < line.length; i += 2) {
      const at: Spot = [line[i][0], line[i][1]];
      const clear = Math.min(...taken.map((x) => gap(at, x)));
      const own = Math.min(
        ...others.flatMap((o) => o.geometry.map((c) => gap(at, [c[0], c[1]]))),
      );
      const score = clear + 0.8 * Math.min(own, clear);
      if (score > top) {
        top = score;
        best = at;
      }
    }
    if (best) taken.push(best);
    return best;
  });
}

export default function AirMapGL({
  routes,
  selectedId,
  fresh,
  focusSegmentIds,
  origin,
  destination,
  home,
  pad,
  fitKey,
  onSelect,
  onFitReady,
  onLoaded,
  labels,
  height,
}: {
  routes: readonly RouteOption[];
  selectedId: string | null;
  /** Changes when a route's per-segment air expires (falls back to one band). */
  fresh: string;
  focusSegmentIds: readonly string[] | null;
  origin: { latitude: number; longitude: number } | null;
  destination: { latitude: number; longitude: number } | null;
  /** Where the map opens before there is a trip. */
  home: { latitude: number; longitude: number };
  pad: MapPad;
  /** Changes when the map should frame again. */
  fitKey: string;
  onSelect: (id: string) => void;
  onFitReady: (fit: () => void) => void;
  onLoaded: () => void;
  labels: { from: string; to: string; min: string };
  /** Map height in px, for the opening frame. */
  height: number;
}) {
  const selected = routes.find((r) => r.id === selectedId);
  const sel = useMemo(
    () => selectedLines(selected, Date.now()),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `fresh` is the clock input; Date.now() is read when it changes
    [selected, fresh],
  );
  const alt = useMemo<Lines>(
    () => ({
      type: 'FeatureCollection',
      features: routes
        .filter((r) => r.id !== selectedId)
        .map((r) => ({
          type: 'Feature',
          properties: { id: r.id, color: ALT, dim: ALT },
          geometry: {
            type: 'LineString',
            coordinates: r.geometry.map((c) => [c[0], c[1]]),
          },
        })),
    }),
    [routes, selectedId],
  );
  const focusKey = focusSegmentIds?.join('|') ?? '';
  const focus = useMemo<Lines>(() => {
    const ids = new Set(focusKey ? focusKey.split('|') : []);
    return ids.size
      ? {
          type: 'FeatureCollection',
          features: sel.features.filter((f) => ids.has(f.properties.id)),
        }
      : EMPTY;
  }, [focusKey, sel]);
  const first = selected?.geometry[0];
  const last = selected?.geometry.at(-1);
  const oLng = origin?.longitude ?? first?.[0];
  const oLat = origin?.latitude ?? first?.[1];
  const dLng = destination?.longitude ?? last?.[0];
  const dLat = destination?.latitude ?? last?.[1];
  const o = useMemo(
    () =>
      oLng !== undefined && oLat !== undefined
        ? ([oLng, oLat] as const)
        : undefined,
    [oLng, oLat],
  );
  const d = useMemo(
    () =>
      dLng !== undefined && dLat !== undefined
        ? ([dLng, dLat] as const)
        : undefined,
    [dLng, dLat],
  );
  const points = useMemo(() => {
    if (focus.features.length)
      return focus.features.flatMap(
        (f) => f.geometry.coordinates as [number, number][],
      );
    const pts: (readonly [number, number])[] = routes.flatMap(
      (r) => r.geometry,
    );
    if (o) pts.push(o);
    if (d) pts.push(d);
    return pts;
  }, [focus, routes, o, d]);
  const tags = useMemo(() => {
    if (routes.length < 2) return [];
    const spots = tagSpots(routes);
    return routes.map((route, i) => ({ route, at: spots[i] }));
  }, [routes]);
  // Opens framed on the trip (read once: later framing is the Framer's job).
  const [initial] = useState(() => {
    const b = boundsOf(points);
    return b
      ? {
          bounds: b,
          fitBoundsOptions: {
            padding: fitPadding(pad, height),
            maxZoom: FIT_MAX_ZOOM,
          },
        }
      : {
          center: [home.longitude, home.latitude] as [number, number],
          zoom: 13,
        };
  });
  const basemap = useBasemap();
  return (
    <Map
      theme="light"
      styles={basemap.styles}
      transformRequest={basemap.transformRequest}
      onMapError={basemap.onMapError}
      onStyleLoad={basemap.onStyleLoad}
      {...initial}
      minZoom={3}
      maxZoom={19}
      attributionControl={false}
      fallback={<span />}
      className="route-airmap"
    >
      <LoadSignal onLoaded={onLoaded} />
      <RouteLayers
        alt={alt}
        sel={sel}
        focus={focus}
        dimmed={focus.features.length > 0}
        onPickAlt={onSelect}
      />
      {tags.map(({ route, at }) => {
        const on = route.id === selectedId;
        return at ? (
          <MapMarker key={route.id} longitude={at[0]} latitude={at[1]}>
            <MarkerContent>
              {/* The rows in the sheet are the accessible chooser; this is the same choice under the finger. */}
              <span
                aria-hidden="true"
                onClick={() => onSelect(route.id)}
                style={{ display: 'block', padding: 8, cursor: 'pointer' }}
              >
                <span
                  style={{
                    display: 'block',
                    padding: '4px 10px',
                    borderRadius: 14,
                    whiteSpace: 'nowrap',
                    fontSize: 13,
                    lineHeight: '18px',
                    fontWeight: 600,
                    background: on ? COLORS.ink : COLORS.white,
                    color: on ? COLORS.white : COLORS.ink,
                    boxShadow: '0 1px 4px rgba(16,22,43,0.22)',
                    transition: 'background-color 220ms, color 220ms',
                  }}
                >
                  {Math.max(1, Math.round(route.durationMinutes))} {labels.min}
                </span>
              </span>
            </MarkerContent>
          </MapMarker>
        ) : null;
      })}
      {o && (
        <MapMarker longitude={o[0]} latitude={o[1]}>
          <MarkerContent>
            <span
              role="img"
              aria-label={labels.from}
              style={{
                display: 'block',
                width: 16,
                height: 16,
                borderRadius: 16,
                boxSizing: 'border-box',
                background: COLORS.white,
                border: '4px solid ' + COLORS.ink,
                boxShadow: '0 1px 3px rgba(16,22,43,0.3)',
              }}
            />
          </MarkerContent>
        </MapMarker>
      )}
      {d && (
        <MapMarker longitude={d[0]} latitude={d[1]}>
          <MarkerContent>
            <span
              role="img"
              aria-label={labels.to}
              style={{
                display: 'block',
                width: 16,
                height: 16,
                borderRadius: 4,
                boxSizing: 'border-box',
                background: COLORS.ink,
                border: '2.5px solid ' + COLORS.white,
                boxShadow: '0 1px 3px rgba(16,22,43,0.35)',
              }}
            />
          </MarkerContent>
        </MapMarker>
      )}
      <Framer
        points={points}
        pad={pad}
        fitKey={fitKey + '|' + focusKey}
        onReady={onFitReady}
      />
    </Map>
  );
}
