import type { RouteMapData } from '../map-data';

export type RouteTravelMode = 'walk' | 'cycle' | 'drive';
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
  /** Always populated by the current service; optional for deployed-client compatibility. */
  monitorCount?: number;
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
