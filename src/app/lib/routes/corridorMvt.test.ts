import { describe, expect, it } from 'vitest';
import {
  CORRIDOR_GRID_SIZE,
  ENV_HIGHWAY,
  ENV_WOOD,
  rasterizeCorridorTile,
} from './corridorMvt';

const enc = new TextEncoder();

function varint(n: number): number[] {
  const out: number[] = [];
  let v = n >>> 0;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v);
  return out;
}

const zigzag = (n: number) => (n << 1) ^ (n >> 31);
const ld = (field: number, data: number[]) => [
  ...varint((field << 3) | 2),
  ...varint(data.length),
  ...data,
];
const vi = (field: number, val: number) => [
  ...varint((field << 3) | 0),
  ...varint(val),
];
const str = (field: number, s: string) => ld(field, Array.from(enc.encode(s)));
const packedU32 = (field: number, vals: number[]) =>
  ld(
    field,
    vals.flatMap((v) => varint(v)),
  );
const mvtValStr = (s: string) => ld(4, str(1, s));

function encodeLayer(
  name: string,
  keys: string[],
  vals: string[],
  features: { type: number; tags: number[]; geom: number[] }[],
): number[] {
  return ld(3, [
    ...str(1, name),
    ...features.flatMap((f) =>
      ld(2, [
        ...packedU32(2, f.tags),
        ...vi(3, f.type),
        ...packedU32(4, f.geom),
      ]),
    ),
    ...keys.flatMap((k) => str(3, k)),
    ...vals.flatMap((v) => mvtValStr(v)),
    ...vi(5, 4096),
  ]);
}

describe('rasterizeCorridorTile', () => {
  it('decodes LineString highways and Polygon wood with lazy tag decoding', () => {
    const lineGeom = [
      9,
      zigzag(512),
      zigzag(2048),
      10,
      zigzag(3072),
      zigzag(0),
    ];
    const polyGeom = [
      9,
      zigzag(0),
      zigzag(0),
      26,
      zigzag(2048),
      zigzag(0),
      zigzag(0),
      zigzag(2048),
      zigzag(-2048),
      zigzag(0),
      15,
    ];
    const bytes = new Uint8Array([
      ...encodeLayer(
        'transportation',
        ['name', 'class'],
        ['Unused Road Name', 'motorway'],
        [{ type: 2, tags: [0, 0, 1, 1], geom: lineGeom }],
      ),
      ...encodeLayer(
        'landcover',
        ['name', 'class'],
        ['Unused Park Label', 'wood'],
        [{ type: 3, tags: [0, 0, 1, 1], geom: polyGeom }],
      ),
    ]);

    const tile = rasterizeCorridorTile(bytes, 14, 1, 2);
    expect(tile.grid.length).toBe(CORRIDOR_GRID_SIZE * CORRIDOR_GRID_SIZE);

    let highwayCells = 0;
    let woodCells = 0;
    for (let i = 0; i < tile.grid.length; i += 1) {
      if (tile.grid[i] & ENV_HIGHWAY) highwayCells += 1;
      if (tile.grid[i] & ENV_WOOD) woodCells += 1;
    }
    expect(highwayCells).toBeGreaterThan(20);
    expect(woodCells).toBeGreaterThan(200);
  });
});
