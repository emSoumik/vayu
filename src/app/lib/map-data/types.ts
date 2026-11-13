/** The only coordinate order accepted by this contract: GeoJSON [longitude, latitude]. */
export type MapDataCoordinate = readonly [longitude: number, latitude: number];

export interface MapDataLineString {
  readonly type: 'LineString';
  readonly coordinates: readonly MapDataCoordinate[];
}

export type MapDataSourceKind = 'observed' | 'modelled' | 'unrated';
export type MapDataSourceMix = 'observed' | 'modelled' | 'mixed' | 'unrated';
export type MapDataSegmentRating = 'lowest' | 'moderate' | 'higher' | 'unrated';
export type MapDataUncertainty = 'high' | 'medium' | 'low' | 'unrated';

/** Immutable evidence from a fresh station observation. */
export interface ObservedMapDataEvidence {
  readonly kind: 'observed';
  readonly pm25: number;
  readonly measuredAt: string;
  /** Stable provider identities, for example CPCB station ids. */
  readonly sourceIds: readonly string[];
}

/** Immutable evidence from a modelled air-quality provider. */
export interface ModelledMapDataEvidence {
  readonly kind: 'modelled';
  readonly pm25: number;
  readonly timestamp: string;
  /** Stable provider/model identity, for example `open-meteo`. */
  readonly sourceIds: readonly string[];
}

/**
 * The raw per-sample evidence is retained even when observed data is selected.
 * Consumers must use `selectedSource` for the route score, not blend values.
 */
export interface MapDataSampleEvidence {
  readonly selectedSource: MapDataSourceKind;
  readonly observed: ObservedMapDataEvidence | null;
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
  /** Mean of selected endpoint evidence; null unless both endpoints were rated. */
  readonly estimatedPm25: number | null;
  /** Selected evidence lanes only: observed wins over modelled at each sample. */
  readonly sourceMix: MapDataSourceMix;
  readonly sampleCount: number;
  readonly observedSampleCount: number;
  readonly modelledSampleCount: number;
  readonly unratedSampleCount: number;
  readonly sourceIds: readonly string[];
  readonly timestamps: {
    readonly observedAt: string | null;
    readonly modelledAt: string | null;
  };
  /** Newest selected source timestamp, or null when the segment is unrated. */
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
  readonly observedSamples: number;
  readonly modelledSamples: number;
  readonly unratedSamples: number;
  /** Journey-time weight covered by a selected observed or modelled value. */
  readonly ratedFraction: number;
  readonly observedFraction: number;
  readonly modelledFraction: number;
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
