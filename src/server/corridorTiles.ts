import {
  rasterizeCorridorTile,
  tileKey,
  tilesForCorridor,
  type CorridorTileGrid,
  type RoutePoint,
} from '../app/lib/routes';
import {
  TtlCache,
  fetchJsonWithTimeout,
  nonEmptyString,
  raceAbortSignal,
  withTimeout,
} from './http';

export interface TileBundle {
  z: number;
  tiles: Map<string, CorridorTileGrid>;
}

const OPENFREEMAP_TILEJSON_URL = 'https://tiles.openfreemap.org/planet';
const TILE_TIMEOUT_MS = 3_500;
const TILE_TEMPLATE_TTL_MS = 6 * 60 * 60 * 1000;
const TILE_FAILURE_COOLDOWN_MS = 60 * 1000;

function isAllowedTileTemplate(url: string): boolean {
  try {
    const parsed = new URL(url.replace(/\{[zxy]\}/g, '0'));
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'tiles.openfreemap.org' ||
        parsed.hostname.endsWith('.openfreemap.org'))
    );
  } catch {
    return false;
  }
}

const corridorTileCache = new TtlCache<CorridorTileGrid>(
  24 * 60 * 60 * 1000,
  128,
);
const inFlightTiles = new Map<string, Promise<CorridorTileGrid | null>>();
let tileTemplateCache: { value: string; expiresAt: number } | null = null;
let tileTemplateFailedUntil = 0;
let inFlightTileTemplate: Promise<string | null> | null = null;

export function clearCorridorTileCache(): void {
  corridorTileCache.clear();
  inFlightTiles.clear();
  tileTemplateCache = null;
  tileTemplateFailedUntil = 0;
  inFlightTileTemplate = null;
}

async function resolveTileTemplate(
  signal: AbortSignal,
): Promise<string | null> {
  const now = Date.now();
  if (tileTemplateCache && now < tileTemplateCache.expiresAt) {
    return tileTemplateCache.value;
  }
  if (now < tileTemplateFailedUntil) return null;
  if (inFlightTileTemplate) {
    return raceAbortSignal(inFlightTileTemplate, signal).catch(() => null);
  }

  const work = (async (): Promise<string | null> => {
    try {
      const { response, payload } = await fetchJsonWithTimeout<{
        tiles?: unknown;
      }>(
        OPENFREEMAP_TILEJSON_URL,
        { headers: { accept: 'application/json' } },
        TILE_TIMEOUT_MS,
      );
      const first =
        response.ok && Array.isArray(payload?.tiles) ? payload.tiles[0] : null;
      if (!nonEmptyString(first) || !isAllowedTileTemplate(first)) {
        tileTemplateFailedUntil = Date.now() + TILE_FAILURE_COOLDOWN_MS;
        return null;
      }
      tileTemplateCache = {
        value: first,
        expiresAt: Date.now() + TILE_TEMPLATE_TTL_MS,
      };
      return first;
    } catch {
      tileTemplateFailedUntil = Date.now() + TILE_FAILURE_COOLDOWN_MS;
      return null;
    } finally {
      inFlightTileTemplate = null;
    }
  })();

  inFlightTileTemplate = work;
  return raceAbortSignal(work, signal).catch(() => null);
}

async function loadSingleTile(
  template: string,
  z: number,
  x: number,
  y: number,
  signal: AbortSignal,
): Promise<CorridorTileGrid | null> {
  const key = tileKey(z, x, y);
  const cached = corridorTileCache.get(key);
  if (cached) return cached;
  const existing = inFlightTiles.get(key);
  if (existing) return raceAbortSignal(existing, signal).catch(() => null);

  const url = template
    .replace('{z}', String(z))
    .replace('{x}', String(x))
    .replace('{y}', String(y));

  const work = (async (): Promise<CorridorTileGrid | null> => {
    try {
      return await withTimeout(
        async (tileSignal) => {
          const response = await fetch(url, { signal: tileSignal });
          if (!response.ok) return null;
          const bytes = new Uint8Array(await response.arrayBuffer());
          const grid = rasterizeCorridorTile(bytes, z, x, y);
          corridorTileCache.set(key, grid);
          return grid;
        },
        undefined,
        TILE_TIMEOUT_MS,
      );
    } catch {
      return null;
    } finally {
      inFlightTiles.delete(key);
    }
  })();

  inFlightTiles.set(key, work);
  return raceAbortSignal(work, signal).catch(() => null);
}

export async function loadCorridorTiles(
  origin: RoutePoint,
  destination: RoutePoint,
  signal: AbortSignal,
): Promise<TileBundle> {
  const plan = tilesForCorridor(origin, destination, 4);
  const tiles = new Map<string, CorridorTileGrid>();
  const missing = [];
  for (const coord of plan.tiles) {
    const key = tileKey(coord.z, coord.x, coord.y);
    const cached = corridorTileCache.get(key);
    if (cached) tiles.set(key, cached);
    else missing.push(coord);
  }
  if (missing.length === 0) return { z: plan.z, tiles };

  const template = await resolveTileTemplate(signal);
  if (!template) return { z: plan.z, tiles };

  const loaded = await Promise.all(
    missing.map((coord) =>
      loadSingleTile(template, coord.z, coord.x, coord.y, signal),
    ),
  );
  for (const grid of loaded) {
    if (grid) tiles.set(tileKey(grid.z, grid.x, grid.y), grid);
  }
  return { z: plan.z, tiles };
}
