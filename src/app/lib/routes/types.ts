import type { RouteMapData } from '../map-data';

export type RouteTravelMode = 'walk' | 'cycle';
export type RouteCoordinate = readonly [longitude: number, latitude: number];

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export interface RouteRequest {
  origin: RoutePoint;
  destination: RoutePoint;
  mode: RouteTravelMode;
  maxAlternatives?: 1 | 2 | 3;
  signal?: AbortSignal;
}

export type RoutePollutionSourceMix =
  'observed' | 'modelled' | 'mixed' | 'unrated';
export type RoutePollutionConfidence = 'high' | 'medium' | 'low' | 'unrated';
export type RouteVisualRole =
  'cleanest' | 'fastest' | 'direct' | 'standard' | 'unrated';

export interface RoutePollutionScore {
  /** Time-weighted PM2.5 in µg/m³. null means this route could not be rated. */
  pm25: number | null;
  sourceMix: RoutePollutionSourceMix;
  confidence: RoutePollutionConfidence;
  sampleCount: number;
  observedSampleCount: number;
  modelledSampleCount: number;
  unratedSampleCount: number;
  /** Unique fresh CPCB stations contributing to route samples. */
  monitorCount: number;
  timestamps: {
    /** Most recent fresh CPCB observation contributing to this score. */
    observedAt: string | null;
    /** Most recent Open-Meteo model timestamp contributing to this score. */
    modelledAt: string | null;
  };
}

export interface RouteFlags {
  cleanest: boolean;
  fastest: boolean;
  direct: boolean;
}

export type RouteHighlight =
  | 'parks'
  | 'trees'
  | 'waterfront'
  | 'avoids-highways'
  | 'quiet-paths'
  | 'busy-roads'
  | 'unpaved-dust'
  | 'steep-climb'
  | 'flat'
  | 'high-uv-shade';

export type RouteEnvironmentSource =
  | 'osm-tiles'
  | 'ors-waytype'
  | 'open-meteo-context';

export interface RouteAirContext {
  pm10: number | null;
  no2: number | null;
  ozone: number | null;
  uvIndex: number | null;
}

export interface RouteEnvironment {
  /** 0–100 composite corridor score (higher = greener, quieter, lower traffic/dust/climb). */
  greenScore: number;
  /** Share of route (0–1) inside or adjacent to parks, gardens, trees, or woods. */
  greenCoverRatio: number;
  /** Share of route (0–1) specifically under tree canopy or woods. */
  treeCanopyRatio: number;
  /** Share of route (0–1) on or adjacent to motorways, trunks, or primary arterials. */
  highwayRatio: number;
  /** Share of route (0–1) on dedicated footways, cycleways, paths, or quiet streets. */
  quietWayRatio: number;
  /** Share of route (0–1) beside lakes, rivers, or water bodies. */
  waterRatio: number;
  /** Share of route (0–1) on unpaved, gravel, dirt, or construction surfaces. */
  unpavedRatio: number;
  /** Share of route (0–1) near tunnels, underpasses, or industrial/rail zones. */
  hotspotRatio: number;
  /** Total uphill ascent in meters, or null when unavailable. */
  ascentMeters: number | null;
  /** Share of route (0–1) with steep uphill grade (>4%, raises breathing rate). */
  steepRatio: number;
  /** Corridor exposure multiplier relative to ambient PM2.5 (0.78–1.28). */
  exposureFactor: number;
  /** Corridor-adjusted PM2.5 estimate (ambient pm25 × exposureFactor), or null when unrated. */
  adjustedPm25: number | null;
  context: RouteAirContext;
  highlights: RouteHighlight[];
  sources: RouteEnvironmentSource[];
}

/** Public, same-origin route result. Geometry remains GeoJSON [lng, lat] order. */
export interface RouteOption {
  id: string;
  /** Human-readable server-provided road route label. */
  name: string;
  geometry: RouteCoordinate[];
  durationSeconds: number;
  distanceMeters: number;
  durationMinutes: number;
  distanceKm: number;
  pollution: RoutePollutionScore;
  flags: RouteFlags;
  visualRole: RouteVisualRole;
  attribution: string;
  /** Optional so clients remain compatible with deployed route services predating map data. */
  mapData?: RouteMapData;
  /** Optional corridor analysis (parks, trees, highway share, surface dust, ascent, NO2/UV context). */
  environment?: RouteEnvironment;
}

export interface RouteAlternatives {
  /** Number requested by the client, including the primary route. */
  requested: number;
  /** Usable road routes returned by openrouteservice. */
  returned: number;
  /** Present when the provider returned fewer routes than requested. */
  warning?: string;
}

export type RouteLoadResult =
  | {
      status: 'available';
      routes: RouteOption[];
      fetchedAt: string;
      attribution: string;
      /** Optional for compatibility with older route deployments. */
      alternatives?: RouteAlternatives;
    }
  | { status: 'error'; routes: []; fetchedAt: string; message: string };
