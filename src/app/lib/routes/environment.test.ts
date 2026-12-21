import { describe, expect, it } from 'vitest';
import {
  CORRIDOR_GRID_SIZE,
  ENV_HIGHWAY,
  ENV_INDUSTRIAL,
  ENV_PARK,
  ENV_PATH,
  ENV_WATER,
  ENV_WOOD,
  lngLatToTileFrac,
  pickParkWaypoint,
  rasterizeCorridorTile,
  sampleCorridorTiles,
  tileKey,
  tilesForCorridor,
} from './corridorMvt';
import {
  computeRouteEnvironment,
  decodePolyline,
  parseOrsRoadProfile,
  routeOverlapRatio,
  selectDiverseCandidates,
} from './environment';
import { classifyRouteOptions } from './scoring';
import type { RouteOption } from './types';

function encodeVarint(value: number): number[] {
  const bytes: number[] = [];
  let v = value >>> 0;
  while (v >= 0x80) {
    bytes.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  bytes.push(v);
  return bytes;
}

const zigzagEncode = (n: number) => ((n << 1) ^ (n >> 31)) >>> 0;

function fieldBytes(field: number, payload: number[]): number[] {
  return [
    ...encodeVarint((field << 3) | 2),
    ...encodeVarint(payload.length),
    ...payload,
  ];
}

function fieldVarint(field: number, value: number): number[] {
  return [...encodeVarint((field << 3) | 0), ...encodeVarint(value)];
}

function utf8(text: string): number[] {
  return [...new TextEncoder().encode(text)];
}

function encodePolygonGeometry(ring: Array<[number, number]>): number[] {
  const ints: number[] = [];
  let cx = 0;
  let cy = 0;
  const [x0, y0] = ring[0];
  ints.push((1 << 3) | 1, zigzagEncode(x0 - cx), zigzagEncode(y0 - cy));
  cx = x0;
  cy = y0;
  const rest = ring.slice(1);
  ints.push((rest.length << 3) | 2);
  for (const [x, y] of rest) {
    ints.push(zigzagEncode(x - cx), zigzagEncode(y - cy));
    cx = x;
    cy = y;
  }
  ints.push((1 << 3) | 7);
  return ints.flatMap(encodeVarint);
}

function encodeLineGeometry(points: Array<[number, number]>): number[] {
  const ints: number[] = [];
  let cx = 0;
  let cy = 0;
  const [x0, y0] = points[0];
  ints.push((1 << 3) | 1, zigzagEncode(x0 - cx), zigzagEncode(y0 - cy));
  cx = x0;
  cy = y0;
  const rest = points.slice(1);
  ints.push((rest.length << 3) | 2);
  for (const [x, y] of rest) {
    ints.push(zigzagEncode(x - cx), zigzagEncode(y - cy));
    cx = x;
    cy = y;
  }
  return ints.flatMap(encodeVarint);
}

function encodeMvtLayer(
  name: string,
  keys: string[],
  values: string[],
  features: Array<{ tags: number[]; type: 2 | 3; geometry: number[] }>,
): number[] {
  const out: number[] = [];
  out.push(...fieldBytes(1, utf8(name)));
  for (const feat of features) {
    const fBytes = [
      ...fieldBytes(2, feat.tags.flatMap(encodeVarint)),
      ...fieldVarint(3, feat.type),
      ...fieldBytes(4, feat.geometry),
    ];
    out.push(...fieldBytes(2, fBytes));
  }
  for (const k of keys) out.push(...fieldBytes(3, utf8(k)));
  for (const v of values) out.push(...fieldBytes(4, fieldBytes(1, utf8(v))));
  out.push(...fieldVarint(5, 4096));
  return fieldBytes(3, out);
}

describe('corridorMvt', () => {
  it('wire-skips irrelevant layers and rasterizes parks, woods, water, highways, and paths', () => {
    const [tx, ty] = lngLatToTileFrac(77.5946, 12.9716, 14).map(Math.floor);

    const tileBytes = new Uint8Array([
      // Ignored layer (should be skipped cleanly)
      ...encodeMvtLayer(
        'building',
        ['class'],
        ['yes'],
        [
          {
            tags: [0, 0],
            type: 3,
            geometry: encodePolygonGeometry([
              [0, 0],
              [4096, 0],
              [4096, 4096],
              [0, 4096],
            ]),
          },
        ],
      ),
      // Top-left quadrant: wooded park
      ...encodeMvtLayer(
        'landcover',
        ['class'],
        ['wood'],
        [
          {
            tags: [0, 0],
            type: 3,
            geometry: encodePolygonGeometry([
              [256, 256],
              [1800, 256],
              [1800, 1800],
              [256, 1800],
            ]),
          },
        ],
      ),
      // Bottom-right: water & industrial
      ...encodeMvtLayer(
        'water',
        ['class'],
        ['lake'],
        [
          {
            tags: [0, 0],
            type: 3,
            geometry: encodePolygonGeometry([
              [2500, 2500],
              [3500, 2500],
              [3500, 3500],
              [2500, 3500],
            ]),
          },
        ],
      ),
      ...encodeMvtLayer(
        'landuse',
        ['class'],
        ['industrial'],
        [
          {
            tags: [0, 0],
            type: 3,
            geometry: encodePolygonGeometry([
              [3600, 3600],
              [4000, 3600],
              [4000, 4000],
              [3600, 4000],
            ]),
          },
        ],
      ),
      // Horizontal highway along bottom (y=3072) and footway through park (y=1024)
      ...encodeMvtLayer(
        'transportation',
        ['class', 'subclass'],
        ['motorway', 'path', 'footway'],
        [
          {
            tags: [0, 0],
            type: 2,
            geometry: encodeLineGeometry([
              [0, 3072],
              [4096, 3072],
            ]),
          },
          {
            tags: [0, 1, 1, 2],
            type: 2,
            geometry: encodeLineGeometry([
              [256, 1024],
              [1800, 1024],
            ]),
          },
        ],
      ),
    ]);

    const grid = rasterizeCorridorTile(tileBytes, 14, tx, ty);
    expect(grid.grid).toHaveLength(CORRIDOR_GRID_SIZE * CORRIDOR_GRID_SIZE);

    // Cell inside wood/park + footway (1024/4096 = 16/64)
    const parkCell = grid.grid[16 * CORRIDOR_GRID_SIZE + 16];
    expect(parkCell & ENV_WOOD).toBeTruthy();
    expect(parkCell & ENV_PARK).toBeTruthy();
    expect(parkCell & ENV_PATH).toBeTruthy();

    // Cell inside lake (3000/4096 ≈ 46)
    const waterCell = grid.grid[46 * CORRIDOR_GRID_SIZE + 46];
    expect(waterCell & ENV_WATER).toBeTruthy();

    // Cell on highway (y=3072 -> gy=48, x=512 -> gx=8)
    const hwyCell = grid.grid[48 * CORRIDOR_GRID_SIZE + 8];
    expect(hwyCell & ENV_HIGHWAY).toBeTruthy();

    // Industrial cell
    const indCell = grid.grid[59 * CORRIDOR_GRID_SIZE + 59];
    expect(indCell & ENV_INDUSTRIAL).toBeTruthy();

    // Discovered park centroid
    expect(grid.parks.length).toBeGreaterThanOrEqual(1);
  });

  it('samples higher green cover through park corridor and higher highway ratio on motorway', () => {
    const origin = { latitude: 12.9716, longitude: 77.5946 };
    const destination = { latitude: 12.976, longitude: 77.6 };
    const plan = tilesForCorridor(origin, destination, 4);
    expect(plan.z).toBe(14);
    expect(plan.tiles.length).toBeGreaterThanOrEqual(1);
    expect(plan.tiles.length).toBeLessThanOrEqual(4);

    // Synthetic tile grids: left half green, right half motorway
    const tiles = new Map<string, ReturnType<typeof rasterizeCorridorTile>>();
    for (const t of plan.tiles) {
      const grid = new Uint8Array(CORRIDOR_GRID_SIZE * CORRIDOR_GRID_SIZE);
      for (let gy = 0; gy < CORRIDOR_GRID_SIZE; gy += 1) {
        for (let gx = 0; gx < CORRIDOR_GRID_SIZE; gx += 1) {
          grid[gy * CORRIDOR_GRID_SIZE + gx] =
            gx < CORRIDOR_GRID_SIZE / 2
              ? ENV_PARK | ENV_WOOD | ENV_PATH
              : ENV_HIGHWAY;
        }
      }
      tiles.set(tileKey(t.z, t.x, t.y), {
        ...t,
        grid,
        parks: [{ longitude: 77.596, latitude: 12.974, area: 400_000 }],
      });
    }

    const metrics = sampleCorridorTiles(
      [
        [origin.longitude, origin.latitude],
        [destination.longitude, destination.latitude],
      ],
      tiles,
      plan.z,
    );
    expect(metrics).not.toBeNull();
    expect(metrics!.sampleCoverage).toBeCloseTo(1);
    expect(metrics!.greenCoverRatio + metrics!.highwayRatio).toBeGreaterThan(0);

    const wp = pickParkWaypoint(
      { latitude: 12.97, longitude: 77.59 },
      { latitude: 12.98, longitude: 77.6 },
      [...tiles.values()],
      [
        [
          [77.59, 12.97],
          [77.59, 12.98],
          [77.6, 12.98],
        ],
      ],
    );
    expect(wp).toEqual({ latitude: 12.974, longitude: 77.596 });
  });
});

describe('route environment scoring and diversity', () => {
  it('parses ORS road waytype, surface dust, and steepness extras', () => {
    const profile = parseOrsRoadProfile(
      {
        waytype: {
          summary: [
            { value: 1, distance: 600, amount: 60 },
            { value: 7, distance: 400, amount: 40 },
          ],
        },
        surface: {
          summary: [{ value: 10, distance: 250, amount: 25 }],
        },
        steepness: {
          summary: [{ value: 3, distance: 200, amount: 20 }],
        },
      },
      1000,
      85.4,
    );
    expect(profile).toMatchObject({
      highwayRatio: 0.6,
      quietWayRatio: 0.4,
      dedicatedPathRatio: 0.4,
      unpavedRatio: 0.25,
      steepRatio: 0.2,
      ascentMeters: 85,
    });
  });

  it('scores greener, highway-avoiding corridors significantly lower exposure than highways', () => {
    const greenEnv = computeRouteEnvironment({
      ambientPm25: 35,
      tileMetrics: {
        greenCoverRatio: 0.55,
        treeCanopyRatio: 0.35,
        waterRatio: 0.15,
        highwayRatio: 0.05,
        quietWayRatio: 0.8,
        hotspotRatio: 0,
        sampleCoverage: 1,
      },
      roadProfile: {
        highwayRatio: 0.05,
        quietWayRatio: 0.85,
        dedicatedPathRatio: 0.7,
        unpavedRatio: 0,
        steepRatio: 0,
        ascentMeters: 12,
      },
      airContext: { pm10: 40, no2: 20, ozone: 45, uvIndex: 7 },
      mode: 'walk',
    })!;

    const highwayEnv = computeRouteEnvironment({
      ambientPm25: 35,
      tileMetrics: {
        greenCoverRatio: 0.02,
        treeCanopyRatio: 0,
        waterRatio: 0,
        highwayRatio: 0.85,
        quietWayRatio: 0.05,
        hotspotRatio: 0.2,
        sampleCoverage: 1,
      },
      roadProfile: {
        highwayRatio: 0.85,
        quietWayRatio: 0.05,
        dedicatedPathRatio: 0,
        unpavedRatio: 0.25,
        steepRatio: 0.2,
        ascentMeters: 95,
      },
      airContext: { pm10: 75, no2: 45, ozone: 45, uvIndex: 7 },
      mode: 'walk',
    })!;

    expect(greenEnv.greenScore).toBeGreaterThan(80);
    expect(greenEnv.exposureFactor).toBeLessThan(0.9);
    expect(greenEnv.adjustedPm25!).toBeLessThan(32);
    expect(greenEnv.highlights).toContain('trees');
    expect(greenEnv.highlights).toContain('high-uv-shade');

    expect(highwayEnv.greenScore).toBeLessThan(25);
    expect(highwayEnv.exposureFactor).toBeGreaterThan(1.18);
    expect(highwayEnv.adjustedPm25!).toBeGreaterThan(41);
    expect(highwayEnv.highlights).toContain('busy-roads');
    expect(highwayEnv.highlights).toContain('unpaved-dust');

    const makeOption = (
      id: string,
      env: typeof greenEnv,
      sec: number,
    ): RouteOption => ({
      id,
      name: id,
      geometry: [
        [77.59, 12.97],
        [77.6, 12.98],
      ],
      durationSeconds: sec,
      distanceMeters: 2000,
      durationMinutes: Math.round(sec / 60),
      distanceKm: 2,
      pollution: {
        pm25: 35,
        sourceMix: 'modelled',
        confidence: 'low',
        sampleCount: 12,
        observedSampleCount: 0,
        modelledSampleCount: 12,
        unratedSampleCount: 0,
        monitorCount: 0,
        timestamps: { observedAt: null, modelledAt: '2026-08-13T10:00:00Z' },
      },
      flags: { cleanest: false, fastest: false, direct: false },
      visualRole: 'standard',
      attribution: 'test',
      environment: env,
    });

    const classified = classifyRouteOptions([
      makeOption('highway', highwayEnv, 1200),
      makeOption('green', greenEnv, 1320),
    ]);
    expect(classified.find((r) => r.id === 'green')?.flags.cleanest).toBe(true);
    expect(classified.find((r) => r.id === 'highway')?.flags.fastest).toBe(
      true,
    );
  });

  it('decodes precision-6 Valhalla polylines and deduplicates identical corridors', () => {
    const coords: Array<[number, number]> = [
      [77.5946, 12.9716],
      [77.598, 12.974],
      [77.601, 12.9765],
    ];
    let encoded = '';
    let pLat = 0;
    let pLng = 0;
    const enc = (v: number) => {
      let s = v < 0 ? ~(v << 1) : v << 1;
      while (s >= 0x20) {
        encoded += String.fromCharCode((0x20 | (s & 0x1f)) + 63);
        s >>= 5;
      }
      encoded += String.fromCharCode(s + 63);
    };
    for (const [lng, lat] of coords) {
      const iLat = Math.round(lat * 1e6);
      const iLng = Math.round(lng * 1e6);
      enc(iLat - pLat);
      enc(iLng - pLng);
      pLat = iLat;
      pLng = iLng;
    }
    const decoded = decodePolyline(encoded, 6);
    expect(decoded).toHaveLength(3);
    expect(decoded[0][0]).toBeCloseTo(77.5946, 5);
    expect(decoded[0][1]).toBeCloseTo(12.9716, 5);
    expect(routeOverlapRatio(coords, decoded)).toBe(1);

    const distinct: Array<[number, number]> = [
      [77.5946, 12.9716],
      [77.588, 12.975],
      [77.601, 12.9765],
    ];
    const selected = selectDiverseCandidates(
      [
        {
          geometry: coords,
          distanceMeters: 1500,
          durationSeconds: 900,
          richness: 1,
          provider: 'valhalla',
        },
        {
          geometry: decoded,
          distanceMeters: 1500,
          durationSeconds: 900,
          richness: 2,
          provider: 'ors',
        },
        {
          geometry: distinct,
          distanceMeters: 1700,
          durationSeconds: 1020,
          richness: 1,
          provider: 'valhalla',
        },
        {
          geometry: distinct,
          distanceMeters: 4000,
          durationSeconds: 2500,
          richness: 1,
          provider: 'ors',
        },
      ],
      3,
    );
    expect(selected).toHaveLength(2);
    expect(selected[0].richness).toBe(2);
  });
});
