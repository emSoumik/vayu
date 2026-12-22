/** The only coordinate order accepted by this contract: GeoJSON [longitude, latitude]. */
export type MapDataCoordinate = readonly [longitude: number, latitude: number];

export interface MapDataLineString {
  readonly type: 'LineString';
  readonly coordinates: readonly MapDataCoordinate[];
}

export type MapDataSourceMix = 'modelled' | 'unrated';
export type MapDataSegmentRating = 'lowest' | 'moderate' | 'higher' | 'unrated';
export type MapDataUncertainty = 'low' | 'unrated';

/** Immutable evidence from a modelled air-quality provider. */
export interface ModelledMapDataEvidence {
  readonly kind: 'modelled';
  readonly pm25: number;
  readonly timestamp: string;
  /** Stable provider/model identity, for example `open-meteo`. */
  readonly sourceIds: readonly string[];
}

/** null means the sample has no air value and stays unrated. */
export interface MapDataSampleEvidence {
  readonly modelled: ModelledMapDataEvidence | null;
}

export interface MapDataSample {
  readonly coordinate: MapDataCoordinate;
  /** Relative travelled-distance progress, inclusive of 0 and 1. */
  readonly progress: number;
  /** Relative journey-time weight used by the server's aggregate score. */
  readonly weight: number;
  readonly evidence: MapDataSampleEvidence;
}

export interface MapDataSegmentSummary {
  /** Mean of the endpoint evidence; null unless both endpoints were rated. */
  readonly estimatedPm25: number | null;
  readonly sourceMix: MapDataSourceMix;
  readonly sampleCount: number;
  readonly modelledSampleCount: number;
  readonly unratedSampleCount: number;
  readonly sourceIds: readonly string[];
  /** Newest model timestamp, or null when the segment is unrated. */
  readonly validAt: string | null;
}

export interface MapDataSegment {
  readonly id: string;
  /** A contiguous subsection of the provider route, never a reconstructed shortcut. */
  readonly geometry: MapDataLineString;
  readonly startSampleIndex: number;
  readonly endSampleIndex: number;
  readonly rating: MapDataSegmentRating;
  readonly summary: MapDataSegmentSummary;
}

export interface MapDataCoverage {
  readonly totalSamples: number;
  readonly ratedSamples: number;
  readonly unratedSamples: number;
  /** Journey-time weight covered by a modelled value. */
  readonly ratedFraction: number;
}

export interface MapDataUncertaintySummary {
  /** Mirrors the aggregate score's confidence without changing its semantics. */
  readonly level: MapDataUncertainty;
  /** Uncovered route-time weight (0 means every sample was rated). */
  readonly unratedFraction: number;
}

/** Versioned, platform-neutral representation for a route's map overlay. */
export interface RouteMapData {
  readonly schemaVersion: 1;
  readonly algorithmVersion: string;
  readonly generatedAt: string;
  /** Clients must not treat this overlay as current beyond this timestamp. */
  readonly expiresAt: string;
  readonly coverage: MapDataCoverage;
  readonly uncertainty: MapDataUncertaintySummary;
  readonly samples: readonly MapDataSample[];
  readonly segments: readonly MapDataSegment[];
}
