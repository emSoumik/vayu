import { sampleRouteEvenly } from './sampling';
import type { RouteCoordinate, RoutePoint } from './types';

export const CORRIDOR_GRID_SIZE = 64;

export const ENV_WOOD = 1;
export const ENV_PARK = 2;
export const ENV_WATER = 4;
export const ENV_HIGHWAY = 8;
export const ENV_PRIMARY = 16;
export const ENV_TUNNEL = 32;
export const ENV_INDUSTRIAL = 64;
export const ENV_PATH = 128;

export interface CorridorPark {
  readonly longitude: number;
  readonly latitude: number;
  readonly area: number;
}

export interface CorridorTileGrid {
  readonly z: number;
  readonly x: number;
  readonly y: number;
  readonly grid: Uint8Array;
  readonly parks: readonly CorridorPark[];
}

export interface CorridorTileMetrics {
  readonly greenCoverRatio: number;
  readonly treeCanopyRatio: number;
  readonly waterRatio: number;
  readonly highwayRatio: number;
  readonly quietWayRatio: number;
  readonly hotspotRatio: number;
  readonly sampleCoverage: number;
}

export interface TileCoord {
  readonly z: number;
  readonly x: number;
  readonly y: number;
}

const TARGET_LAYERS = new Set([
  'landcover',
  'park',
  'landuse',
  'water',
  'waterway',
  'transportation',
]);

const GREEN_SUBCLASSES = new Set([
  'park',
  'garden',
  'recreation_ground',
  'scrub',
  'orchard',
  'allotments',
  'plant_nursery',
]);

const DECODER = new TextDecoder();

export function tileKey(z: number, x: number, y: number): string {
  return `${z}/${x}/${y}`;
}

export function lngLatToTileFrac(
  longitude: number,
  latitude: number,
  zoom: number,
): [number, number] {
  const n = 2 ** zoom;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, latitude));
  const rad = (clampedLat * Math.PI) / 180;
  const x = ((longitude + 180) / 360) * n;
  const y =
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
  return [x, y];
}

export function tileFracToLngLat(
  xFrac: number,
  yFrac: number,
  zoom: number,
): [number, number] {
  const n = 2 ** zoom;
  const longitude = (xFrac / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * yFrac) / n)));
  const latitude = (latRad * 180) / Math.PI;
  return [longitude, latitude];
}

export function approxMeters(a: RouteCoordinate, b: RouteCoordinate): number {
  const meanLatRad = (((a[1] + b[1]) / 2) * Math.PI) / 180;
  const dy = (b[1] - a[1]) * 111_320;
  const dx = (b[0] - a[0]) * 111_320 * Math.cos(meanLatRad);
  return Math.hypot(dx, dy);
}

function approxKm(a: RoutePoint, b: RoutePoint): number {
  return (
    approxMeters([a.longitude, a.latitude], [b.longitude, b.latitude]) / 1000
  );
}

/** Picks 1–4 OpenMapTiles covering the trip corridor at the sharpest zoom that fits. */
export function tilesForCorridor(
  origin: RoutePoint,
  destination: RoutePoint,
  maxTiles = 4,
): { z: number; tiles: TileCoord[] } {
  const spanKm = approxKm(origin, destination);
  const padDeg = Math.min(0.012, Math.max(0.003, spanKm * 0.0015));
  const minLng = Math.min(origin.longitude, destination.longitude) - padDeg;
  const maxLng = Math.max(origin.longitude, destination.longitude) + padDeg;
  const minLat = Math.min(origin.latitude, destination.latitude) - padDeg;
  const maxLat = Math.max(origin.latitude, destination.latitude) + padDeg;

  const startZoom = spanKm <= 6 ? 14 : spanKm <= 16 ? 13 : 12;
  for (let z = startZoom; z >= 11; z -= 1) {
    const [x0, y0] = lngLatToTileFrac(minLng, maxLat, z).map(Math.floor);
    const [x1, y1] = lngLatToTileFrac(maxLng, minLat, z).map(Math.floor);
    const count = (x1 - x0 + 1) * (y1 - y0 + 1);
    if (count <= maxTiles || z === 11) {
      const tiles: TileCoord[] = [];
      for (let x = x0; x <= x1 && tiles.length < maxTiles; x += 1) {
        for (let y = y0; y <= y1 && tiles.length < maxTiles; y += 1) {
          tiles.push({ z, x, y });
        }
      }
      return { z, tiles };
    }
  }
  const [x, y] = lngLatToTileFrac(origin.longitude, origin.latitude, 12).map(
    Math.floor,
  );
  return { z: 12, tiles: [{ z: 12, x, y }] };
}

let varintPos = 0;

function readVarintFast(buf: Uint8Array, start: number): number {
  let val = 0;
  let shift = 0;
  let pos = start;
  while (pos < buf.length && shift <= 35) {
    const byte = buf[pos++];
    val += (byte & 0x7f) * (shift < 28 ? 1 << shift : 2 ** shift);
    if ((byte & 0x80) === 0) {
      varintPos = pos;
      return val;
    }
    shift += 7;
  }
  while (pos < buf.length && (buf[pos++] & 0x80) !== 0) {
    // Drain malformed oversized varints without looping or overflowing to Infinity.
  }
  varintPos = pos;
  return val;
}

function skipWireField(buf: Uint8Array, pos: number, wire: number): number {
  if (wire === 0) {
    readVarintFast(buf, pos);
    return varintPos;
  }
  if (wire === 1) return pos + 8;
  if (wire === 2) {
    const len = readVarintFast(buf, pos);
    return varintPos + len;
  }
  if (wire === 5) return pos + 4;
  return buf.length;
}

const zigzag = (n: number): number => (n >>> 1) ^ -(n & 1);

function readStringRange(
  buf: Uint8Array,
  start: number,
  end: number,
): [number, number] | null {
  let pos = start;
  while (pos < end) {
    const tag = readVarintFast(buf, pos);
    const p1 = varintPos;
    const field = tag >> 3;
    const wire = tag & 7;
    if (field === 1 && wire === 2) {
      const len = readVarintFast(buf, p1);
      const p2 = varintPos;
      return [p2, p2 + len];
    }
    pos = skipWireField(buf, p1, wire);
  }
  return null;
}

function bitForFeature(
  layer: string,
  cls: string | null,
  sub: string | null,
  brunnel: string | null,
): number {
  if (layer === 'park') return ENV_PARK;
  if (layer === 'landcover') {
    if (cls === 'wood' || sub === 'forest' || sub === 'wood')
      return ENV_WOOD | ENV_PARK;
    if (
      cls === 'grass' ||
      cls === 'wetland' ||
      (sub && GREEN_SUBCLASSES.has(sub))
    )
      return ENV_PARK;
    return 0;
  }
  if (layer === 'landuse') {
    if (cls === 'park' || cls === 'cemetery' || cls === 'recreation_ground')
      return ENV_PARK;
    if (cls === 'industrial' || cls === 'railway') return ENV_INDUSTRIAL;
    return 0;
  }
  if (layer === 'water' || layer === 'waterway') {
    return cls === 'drain' || cls === 'ditch' ? 0 : ENV_WATER;
  }
  if (layer === 'transportation') {
    let bit = 0;
    if (cls === 'motorway' || cls === 'trunk') bit = ENV_HIGHWAY;
    else if (cls === 'primary') bit = ENV_PRIMARY;
    else if (
      cls === 'path' ||
      cls === 'track' ||
      sub === 'footway' ||
      sub === 'cycleway' ||
      sub === 'pedestrian'
    ) {
      bit = ENV_PATH;
    }
    if (brunnel === 'tunnel') bit |= ENV_TUNNEL;
    return bit;
  }
  return 0;
}

function drawGridLine(
  grid: Uint8Array,
  scale: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  bit: number,
): void {
  const gx0 = x0 * scale;
  const gy0 = y0 * scale;
  const gx1 = x1 * scale;
  const gy1 = y1 * scale;
  const steps = Math.max(
    1,
    Math.ceil(Math.max(Math.abs(gx1 - gx0), Math.abs(gy1 - gy0))),
  );
  for (let s = 0; s <= steps; s += 1) {
    const t = s / steps;
    const gx = Math.floor(gx0 + (gx1 - gx0) * t);
    const gy = Math.floor(gy0 + (gy1 - gy0) * t);
    if (
      gx >= 0 &&
      gx < CORRIDOR_GRID_SIZE &&
      gy >= 0 &&
      gy < CORRIDOR_GRID_SIZE
    ) {
      grid[gy * CORRIDOR_GRID_SIZE + gx] |= bit;
    }
  }
}

function fillGridPolygon(
  grid: Uint8Array,
  scale: number,
  rings: readonly (readonly [number, number][])[],
  bit: number,
): { minX: number; maxX: number; minY: number; maxY: number } | null {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const ring of rings) {
    for (const [x, y] of ring) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!Number.isFinite(minX)) return null;
  const gy0 = Math.max(0, Math.floor(minY * scale));
  const gy1 = Math.min(CORRIDOR_GRID_SIZE - 1, Math.floor(maxY * scale));
  if (gy0 === gy1 && Math.floor(minX * scale) === Math.floor(maxX * scale)) {
    const gx = Math.floor(minX * scale);
    if (gx >= 0 && gx < CORRIDOR_GRID_SIZE)
      grid[gy0 * CORRIDOR_GRID_SIZE + gx] |= bit;
    return { minX, maxX, minY, maxY };
  }
  const intersections: number[] = [];
  for (let gy = gy0; gy <= gy1; gy += 1) {
    const py = (gy + 0.5) / scale;
    intersections.length = 0;
    for (const ring of rings) {
      for (let i = 0; i < ring.length - 1; i += 1) {
        const [x1, y1] = ring[i];
        const [x2, y2] = ring[i + 1];
        if ((y1 <= py && y2 > py) || (y2 <= py && y1 > py)) {
          intersections.push(x1 + ((py - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
    }
    intersections.sort((a, b) => a - b);
    for (let i = 0; i + 1 < intersections.length; i += 2) {
      const gx0 = Math.max(0, Math.floor(intersections[i] * scale));
      const gx1 = Math.min(
        CORRIDOR_GRID_SIZE - 1,
        Math.floor(intersections[i + 1] * scale),
      );
      const rowOffset = gy * CORRIDOR_GRID_SIZE;
      for (let gx = gx0; gx <= gx1; gx += 1) grid[rowOffset + gx] |= bit;
    }
  }
  return { minX, maxX, minY, maxY };
}

interface TileTarget {
  readonly z: number;
  readonly x: number;
  readonly y: number;
  readonly grid: Uint8Array;
  readonly parks: CorridorPark[];
}

interface EncodedGeometry {
  readonly start: number;
  readonly end: number;
  readonly type: number;
  readonly bit: number;
}

function rasterizeFeatureGeometry(
  buf: Uint8Array,
  geom: EncodedGeometry,
  extent: number,
  target: TileTarget,
): void {
  const scale = CORRIDOR_GRID_SIZE / extent;
  const isPolygon = geom.type === 3;
  const rings: [number, number][][] | null = isPolygon ? [] : null;
  let ring: [number, number][] | null = null;
  let gp = geom.start;
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;

  while (gp < geom.end) {
    const cmdInt = readVarintFast(buf, gp);
    gp = varintPos;
    const cmd = cmdInt & 7;
    const count = cmdInt >> 3;
    if (cmd === 1 || cmd === 2) {
      for (let i = 0; i < count; i += 1) {
        const dx = readVarintFast(buf, gp);
        const dy = readVarintFast(buf, varintPos);
        gp = varintPos;
        const nx = cx + zigzag(dx);
        const ny = cy + zigzag(dy);
        if (cmd === 1) {
          if (isPolygon && ring && ring.length > 0) rings!.push(ring);
          if (isPolygon) ring = [[nx, ny]];
          sx = nx;
          sy = ny;
        } else if (isPolygon) {
          if (ring) ring.push([nx, ny]);
        } else {
          drawGridLine(target.grid, scale, cx, cy, nx, ny, geom.bit);
        }
        cx = nx;
        cy = ny;
      }
    } else if (cmd === 7 && isPolygon && ring) {
      ring.push([sx, sy]);
      rings!.push(ring);
      ring = null;
    }
  }
  if (isPolygon && ring && ring.length > 0) rings!.push(ring);

  if (isPolygon && rings!.length > 0) {
    const box = fillGridPolygon(target.grid, scale, rings!, geom.bit);
    if (box && geom.bit & (ENV_PARK | ENV_WOOD)) {
      const area = (box.maxX - box.minX) * (box.maxY - box.minY);
      if (area >= 140 * 140) {
        const [longitude, latitude] = tileFracToLngLat(
          target.x + (box.minX + box.maxX) / (2 * extent),
          target.y + (box.minY + box.maxY) / (2 * extent),
          target.z,
        );
        target.parks.push({ longitude, latitude, area });
      }
    }
  }
}

function parseLayer(
  buf: Uint8Array,
  start: number,
  end: number,
  target: TileTarget,
): void {
  let lp = start;
  let name = '';
  let extent = 4096;
  const keys: string[] = [];
  const valRanges: Array<[number, number] | null> = [];
  const features: Array<[number, number]> = [];

  while (lp < end) {
    const tag = readVarintFast(buf, lp);
    const p1 = varintPos;
    const field = tag >> 3;
    const wire = tag & 7;
    if (field === 5 && wire === 0) {
      const v = readVarintFast(buf, p1);
      extent = v || 4096;
      lp = varintPos;
    } else if (wire === 2) {
      const len = readVarintFast(buf, p1);
      const p2 = varintPos;
      const fend = p2 + len;
      if (field === 1) {
        name = DECODER.decode(buf.subarray(p2, fend));
        if (!TARGET_LAYERS.has(name)) return;
      } else if (field === 2) {
        features.push([p2, fend]);
      } else if (field === 3) {
        keys.push(DECODER.decode(buf.subarray(p2, fend)));
      } else if (field === 4) {
        valRanges.push(readStringRange(buf, p2, fend));
      }
      lp = fend;
    } else {
      lp = skipWireField(buf, p1, wire);
    }
  }
  if (!TARGET_LAYERS.has(name) || features.length === 0) return;

  const kClass = keys.indexOf('class');
  const kSub = keys.indexOf('subclass');
  const kBrunnel = keys.indexOf('brunnel');
  // Decode only string values referenced by class, subclass, or brunnel — skipping thousands of localized street names.
  const valCache = new Map<number, string | null>();
  const decodeVal = (idx: number): string | null => {
    const hit = valCache.get(idx);
    if (hit !== undefined) return hit;
    const range = valRanges[idx];
    const decoded = range
      ? DECODER.decode(buf.subarray(range[0], range[1]))
      : null;
    valCache.set(idx, decoded);
    return decoded;
  };

  for (const [fs, fe] of features) {
    let fp = fs;
    let geomType = 0;
    let cls: string | null = null;
    let sub: string | null = null;
    let brunnel: string | null = null;
    let geomStart = -1;
    let geomEnd = -1;

    while (fp < fe) {
      const tag = readVarintFast(buf, fp);
      const p1 = varintPos;
      const field = tag >> 3;
      const wire = tag & 7;
      if (field === 3 && wire === 0) {
        geomType = readVarintFast(buf, p1);
        fp = varintPos;
      } else if (wire === 2) {
        const len = readVarintFast(buf, p1);
        const p2 = varintPos;
        const fend = p2 + len;
        if (field === 2) {
          let tp = p2;
          while (tp < fend) {
            const k = readVarintFast(buf, tp);
            const v = readVarintFast(buf, varintPos);
            tp = varintPos;
            if (k === kClass) cls = decodeVal(v);
            else if (k === kSub) sub = decodeVal(v);
            else if (k === kBrunnel) brunnel = decodeVal(v);
          }
        } else if (field === 4) {
          geomStart = p2;
          geomEnd = fend;
        }
        fp = fend;
      } else {
        fp = skipWireField(buf, p1, wire);
      }
    }

    if (geomStart < 0 || (geomType !== 2 && geomType !== 3)) continue;
    const bit = bitForFeature(name, cls, sub, brunnel);
    if (bit === 0) continue;
    rasterizeFeatureGeometry(
      buf,
      { start: geomStart, end: geomEnd, type: geomType, bit },
      extent,
      target,
    );
  }
}

/**
 * Decodes only green/water/landuse/transportation layers from an OpenMapTiles MVT buffer
 * (wire-skipping buildings, POIs, and labels) into a compact 4 KB 64×64 feature bitmask.
 */
export function rasterizeCorridorTile(
  bytes: Uint8Array,
  z: number,
  x: number,
  y: number,
): CorridorTileGrid {
  const target: TileTarget = {
    z,
    x,
    y,
    grid: new Uint8Array(CORRIDOR_GRID_SIZE * CORRIDOR_GRID_SIZE),
    parks: [],
  };
  let pos = 0;
  while (pos < bytes.length) {
    const tag = readVarintFast(bytes, pos);
    const p1 = varintPos;
    const field = tag >> 3;
    const wire = tag & 7;
    if (field === 3 && wire === 2) {
      const len = readVarintFast(bytes, p1);
      const p2 = varintPos;
      parseLayer(bytes, p2, p2 + len, target);
      pos = p2 + len;
    } else {
      pos = skipWireField(bytes, p1, wire);
    }
  }
  target.parks.sort((a, b) => b.area - a.area);
  return { z, x, y, grid: target.grid, parks: target.parks.slice(0, 12) };
}

function readNeighborhood(
  grid: Uint8Array,
  gx: number,
  gy: number,
): {
  exact: number;
  near: number;
} {
  const exact = grid[gy * CORRIDOR_GRID_SIZE + gx];
  let near = exact;
  const y0 = Math.max(0, gy - 1);
  const y1 = Math.min(CORRIDOR_GRID_SIZE - 1, gy + 1);
  const x0 = Math.max(0, gx - 1);
  const x1 = Math.min(CORRIDOR_GRID_SIZE - 1, gx + 1);
  for (let ny = y0; ny <= y1; ny += 1) {
    const row = ny * CORRIDOR_GRID_SIZE;
    for (let nx = x0; nx <= x1; nx += 1) near |= grid[row + nx];
  }
  return { exact, near };
}

/** Evaluates green cover, tree canopy, water, highway, quiet path, and hotspot shares along a route. */
export function sampleCorridorTiles(
  geometry: readonly RouteCoordinate[],
  tiles: ReadonlyMap<string, CorridorTileGrid>,
  z: number,
): CorridorTileMetrics | null {
  if (geometry.length < 2 || tiles.size === 0) return null;
  const samples = sampleRouteEvenly(geometry, 40);
  let coveredWeight = 0;
  let totalWeight = 0;
  let greenWeight = 0;
  let woodWeight = 0;
  let waterWeight = 0;
  let highwayWeight = 0;
  let pathWeight = 0;
  let hotspotWeight = 0;

  for (const sample of samples) {
    totalWeight += sample.weight;
    const [txFrac, tyFrac] = lngLatToTileFrac(
      sample.coordinate[0],
      sample.coordinate[1],
      z,
    );
    const tx = Math.floor(txFrac);
    const ty = Math.floor(tyFrac);
    const tile = tiles.get(tileKey(z, tx, ty));
    if (!tile) continue;

    coveredWeight += sample.weight;
    const gx = Math.min(
      CORRIDOR_GRID_SIZE - 1,
      Math.max(0, Math.floor((txFrac - tx) * CORRIDOR_GRID_SIZE)),
    );
    const gy = Math.min(
      CORRIDOR_GRID_SIZE - 1,
      Math.max(0, Math.floor((tyFrac - ty) * CORRIDOR_GRID_SIZE)),
    );
    const { exact, near } = readNeighborhood(tile.grid, gx, gy);

    if (exact & (ENV_PARK | ENV_WOOD)) greenWeight += sample.weight;
    else if (near & (ENV_PARK | ENV_WOOD)) greenWeight += sample.weight * 0.65;

    if (exact & ENV_WOOD) woodWeight += sample.weight;
    else if (near & ENV_WOOD) woodWeight += sample.weight * 0.6;

    if (near & ENV_WATER) waterWeight += sample.weight;

    if (exact & ENV_HIGHWAY) highwayWeight += sample.weight;
    else if (near & ENV_HIGHWAY) highwayWeight += sample.weight * 0.75;
    else if (exact & ENV_PRIMARY) highwayWeight += sample.weight * 0.7;
    else if (near & ENV_PRIMARY) highwayWeight += sample.weight * 0.35;

    if (exact & ENV_PATH) pathWeight += sample.weight;
    if (near & (ENV_TUNNEL | ENV_INDUSTRIAL)) hotspotWeight += sample.weight;
  }

  if (coveredWeight === 0 || totalWeight === 0) return null;
  const norm = (value: number) =>
    Math.min(1, Math.max(0, value / coveredWeight));
  return {
    greenCoverRatio: norm(greenWeight),
    treeCanopyRatio: norm(woodWeight),
    waterRatio: norm(waterWeight),
    highwayRatio: norm(highwayWeight),
    quietWayRatio: norm(pathWeight),
    hotspotRatio: norm(hotspotWeight),
    sampleCoverage: coveredWeight / totalWeight,
  };
}

/** Picks the largest park/wood inside the trip corridor ellipse not already visited by existing routes. */
export function pickParkWaypoint(
  origin: RoutePoint,
  destination: RoutePoint,
  tiles: readonly CorridorTileGrid[],
  existingGeometries: readonly (readonly RouteCoordinate[])[],
): RoutePoint | null {
  const directKm = approxKm(origin, destination);
  if (directKm < 0.8 || directKm > 15) return null;

  const existingSamples = existingGeometries.map((geometry) =>
    sampleRouteEvenly(geometry, 16),
  );
  let best: { point: RoutePoint; area: number } | null = null;

  for (const tile of tiles) {
    for (const park of tile.parks) {
      const candidate: RoutePoint = {
        latitude: park.latitude,
        longitude: park.longitude,
      };
      const toOrigin = approxKm(origin, candidate);
      const toDest = approxKm(destination, candidate);
      if (toOrigin < 0.25 || toDest < 0.25) continue;
      if (toOrigin + toDest > directKm * 1.28) continue;

      const alreadyVisited = existingSamples.some((samples) =>
        samples.some(
          (s) =>
            approxKm(candidate, {
              latitude: s.coordinate[1],
              longitude: s.coordinate[0],
            }) < 0.22,
        ),
      );
      if (alreadyVisited) continue;

      if (!best || park.area > best.area) {
        best = { point: candidate, area: park.area };
      }
    }
  }
  return best?.point ?? null;
}
