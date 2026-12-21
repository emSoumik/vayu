import { edgeOpacity } from './skyScroll';
import { SHEET, COLORS, bandIndex, rgbaHex } from '../theme';
import type { HomeTheme } from '../themes/store';
import { TABS, type Tab } from './dockConfig';

const TAB_INDEX = Object.fromEntries(TABS.map((t, i) => [t, i])) as Record<
  Tab,
  number
>;

export const LIFT = [0, 1, 0.42, 0.42] as const;
export const GROUND = 74;
export const MAP_GROUND = '#FAFAF8';
const PALE = '#F4F6FA';

export const HORIZON = [
  {
    day: '#6FB8D6',
    night: '#041E2A',
    glow: '#9FE8C8',
    nglow: '#86DCC4',
    path: 'hue',
  },
  {
    day: '#7FAEE0',
    night: '#0B1838',
    glow: '#FCE08C',
    nglow: '#F4C977',
    path: 'light',
  },
  {
    day: '#8EA6DC',
    night: '#141641',
    glow: '#FFBE85',
    nglow: '#F6A877',
    path: 'light',
  },
  {
    day: '#A59ACB',
    night: '#20133A',
    glow: '#FF9F8E',
    nglow: '#F2907F',
    path: 'hue',
  },
  {
    day: '#A98BCB',
    night: '#220E36',
    glow: '#E9A8EA',
    nglow: '#DC9EE2',
    path: 'hue',
  },
  {
    day: '#B0849A',
    night: '#260A1C',
    glow: '#E896AE',
    nglow: '#E58FA8',
    path: 'hue',
  },
] as const;

export const HORIZON_NEUTRAL = {
  day: '#86AEE0',
  night: '#0B1838',
  glow: '#CFE0F6',
  nglow: '#A9C4EE',
  path: 'hue',
} as const;

export const LIGHT = [
  { h: 0, d: 1, i: 0.7, s: 36, p: 48 },
  { h: 4, d: 1, i: 0.7, s: 36, p: 48 },
  { h: 5.25, d: 0.85, i: 0.85, s: 36, p: 48 },
  { h: 6.5, d: 0.12, i: 1, s: 24, p: 44 },
  { h: 8.5, d: 0.04, i: 0.72, s: 14, p: 42 },
  { h: 12, d: 0, i: 0.55, s: 8, p: 40 },
  { h: 15, d: 0.04, i: 0.7, s: 12, p: 42 },
  { h: 17.25, d: 0.12, i: 1, s: 22, p: 44 },
  { h: 18.5, d: 0.8, i: 1, s: 34, p: 48 },
  { h: 19.75, d: 0.95, i: 0.85, s: 36, p: 48 },
  { h: 21, d: 1, i: 0.7, s: 36, p: 48 },
  { h: 24, d: 1, i: 0.7, s: 36, p: 48 },
] as const;

export const CALM = [
  { top: '#52B497', accent: '#78C7C4', mid: '#CCEBE0', ink: false },
  { top: '#E3BF54', accent: '#F0D57A', mid: '#F8ECC7', ink: true },
  { top: '#E99B5E', accent: '#F2B980', mid: '#FAE0C8', ink: true },
  { top: '#DF7478', accent: '#EA948A', mid: '#F5CBC7', ink: false },
  { top: '#A584D2', accent: '#BDA0DC', mid: '#E2D6F0', ink: false },
  { top: '#6E334E', accent: '#8B4D67', mid: '#DBC0CA', ink: false },
] as const;

export const NEUTRAL = {
  top: '#6F9BD8',
  accent: '#99BFE8',
  mid: '#CFE0F4',
} as const;

export const BLOOM = [
  { field: '#E6EEF4', halo: '#DDF0C4', ring: '#79D3CF', core: '#3FC28F' },
  { field: '#EEF0F2', halo: '#FBE6A6', ring: '#FFAF6E', core: '#F7C531' },
  { field: '#F0DDC3', halo: '#F7D07E', ring: '#FF6B66', core: '#FF8A1E' },
  { field: '#E9E1E6', halo: '#F8BC90', ring: '#F27DA2', core: '#F2565C' },
  { field: '#E7E3F0', halo: '#F2B9C8', ring: '#E27CBA', core: '#B67AE2' },
  { field: '#E7DCE0', halo: '#EDBBA9', ring: '#DC7B8B', core: '#CC5A7E' },
] as const;

export const BLOOM_NEUTRAL = {
  field: '#E7EEF7',
  halo: '#D8E6F8',
  ring: '#A9C6EE',
  core: '#7FA6E0',
} as const;

export const bloomOf = (i: number) => (i < 0 ? BLOOM_NEUTRAL : BLOOM[i]);

const MAX_HORIZON_CACHE = 512;
const horizonBgCache = new Map<string, string>();
const skyDarkCache = new Map<string, boolean>();
const calmBaseCache = new Map<number, string>();
const calmAccentCache = new Map<number, string>();
const bloomBaseCache = new Map<number, string>();
const bloomHaloCache = new Map<number, string>();
const bloomAuraCache = new Map<number, string>();

function setBounded<K, V>(map: Map<K, V>, key: K, value: V, max: number): V {
  if (map.size >= max && !map.has(key)) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, value);
  return value;
}

export const quantizeHour = (h: number) =>
  Math.floor((((h % 24) + 24) % 24) * 2) / 2;
export const hexRgb = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];

const toHex = (r: number, g: number, b: number) =>
  '#' +
  [r, g, b]
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');

const toLin = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const toByte = (v: number) =>
  Math.round(
    Math.min(
      1,
      Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055),
    ) * 255,
  );

export function oklab(hex: string): number[] {
  const [r, g, b] = hexRgb(hex).map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function fromOklab([L, A, B]: number[]): string {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return (
    '#' +
    [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ]
      .map((v) => toByte(v).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function mixOk(a: string, b: string, t: number): string {
  const x = oklab(a);
  const y = oklab(b);
  return fromOklab(x.map((v, k) => v + (y[k] - v) * t));
}

export function oklch(hex: string): number[] {
  const [L, A, B] = oklab(hex);
  return [
    L,
    Math.hypot(A, B),
    ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360,
  ];
}

export const fromOklch = (L: number, C: number, h: number) =>
  fromOklab([
    L,
    C * Math.cos((h * Math.PI) / 180),
    C * Math.sin((h * Math.PI) / 180),
  ]);

export const lum = (hex: string) => {
  const [r, g, b] = hexRgb(hex).map(toLin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const smoothStep = (t: number) => t * t * (3 - 2 * t);

export function blendSrgb(
  baseHex: string,
  topHex: string,
  alpha: number,
): string {
  const a = Math.min(1, Math.max(0, alpha));
  const [br, bg, bb] = hexRgb(baseHex);
  const [tr, tg, tb] = hexRgb(topHex);
  return toHex(br + (tr - br) * a, bg + (tg - bg) * a, bb + (tb - bb) * a);
}

function smoothAlpha(
  p: number,
  from: number,
  to: number,
  a0: number,
  a1: number,
): number {
  if (p <= from) return a0;
  if (p >= to) return a1;
  return a0 + (a1 - a0) * smoothStep((p - from) / (to - from));
}

export function lightAt(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  let k = 0;
  while (k < LIGHT.length - 2 && LIGHT[k + 1].h <= h) k++;
  const a = LIGHT[k];
  const b = LIGHT[k + 1];
  const t = smoothStep((h - a.h) / (b.h - a.h));
  const at = (x: number, y: number) => x + (y - x) * t;
  const raw = at(a.d, b.d);
  const d = raw < 0.45 ? Math.min(raw, 0.12) : Math.max(raw, 0.78);
  const dark = d >= 0.78;
  return {
    d,
    i: at(a.i, b.i),
    s: dark ? Math.max(at(a.s, b.s), 34) : at(a.s, b.s),
    p: dark ? Math.max(at(a.p, b.p), 48) : at(a.p, b.p),
  };
}

function nightPoints(
  zen: string,
  glow: string,
  p: number,
): Array<readonly [string, number]> {
  const [L0, C0, h0] = oklch(zen);
  const [L1, C1, h1] = oklch(glow);
  const cool = h1 >= 120 && h1 <= 235;
  const dh = cool
    ? -((((h0 - h1) % 360) + 360) % 360)
    : (((h1 - h0) % 360) + 360) % 360;
  const out: Array<readonly [string, number]> = [];
  const N = 16;
  for (let k = 0; k <= N; k++) {
    const t = k / N;
    const L = L0 + (L1 - L0) * t ** 2.6;
    const h = h0 + dh * (1 - (1 - t) ** 1.25);
    const C = Math.min(
      0.13,
      C0 + (C1 - C0) * t + 0.028 * Math.sin(Math.PI * t),
    );
    out.push([fromOklch(L, C, h), p * t]);
  }
  return out;
}

function nightLightPoints(
  zen: string,
  glow: string,
  p: number,
): Array<readonly [string, number]> {
  const [L0, C0, h0] = oklch(zen);
  return [
    [zen, 0],
    [fromOklch(L0 + 0.08, C0 + 0.02, h0 + 4), p * 0.42],
    [fromOklch(0.5, 0.085, h0 + 8), p * 0.74],
    [fromOklch(0.74, 0.055, h0 + 10), p * 0.86],
    [mixOk('#FFFFFF', glow, 0.55), p * 0.97],
    [mixOk('#FFFFFF', glow, 0.85), p + 5],
    [glow, p + 10],
  ];
}

export function horizonPoints(
  band: number,
  hour: number,
): Array<readonly [string, number]> {
  const c = band < 0 ? HORIZON_NEUTRAL : HORIZON[band];
  const k = lightAt(hour);
  const zen = mixOk(c.day, c.night, k.d);
  if (k.d >= 0.78) {
    const glow = mixOk(PALE, c.nglow, Math.max(k.i, 0.85));
    const p = k.p + 2;
    const sky =
      c.path === 'light'
        ? nightLightPoints(zen, glow, p)
        : nightPoints(zen, glow, p);
    return [
      ...sky,
      ...(c.path === 'light' ? [] : ([[glow, p + 10]] as const)),
      [mixOk(glow, PALE, 0.4), 74],
      [COLORS.ground, 88],
    ];
  }
  const glow = mixOk(PALE, c.glow, k.i);
  const line = mixOk(glow, '#FFFFFF', 0.12 + 0.18 * k.d);
  return [
    [zen, 0],
    [mixOk(zen, glow, 0.06), k.s * 0.6],
    [mixOk(zen, glow, 0.24), k.s],
    [line, k.p],
    [glow, k.p + 10],
    [mixOk(glow, PALE, 0.35), 72],
    [COLORS.ground, 86],
  ];
}

export function skyDark(hour: number, band = -1): boolean {
  const qh = quantizeHour(hour);
  const key = `${band}@${qh}`;
  const hit = skyDarkCache.get(key);
  if (hit !== undefined) return hit;
  if (lightAt(qh).d >= 0.78)
    return setBounded(skyDarkCache, key, true, MAX_HORIZON_CACHE);
  const pts = horizonPoints(band, qh);
  const ls = [lum(pts[0][0]), lum(pts[1][0])];
  const white = 1.05 / (Math.max(...ls) + 0.05);
  const ink = (Math.min(...ls) + 0.05) / (lum(COLORS.ink) + 0.05);
  return setBounded(skyDarkCache, key, white > ink, MAX_HORIZON_CACHE);
}

export function horizonBg(band: number, hour: number): string {
  const qh = quantizeHour(hour);
  const key = `${band}@${qh}`;
  const hit = horizonBgCache.get(key);
  if (hit !== undefined) return hit;
  const pts = horizonPoints(band, qh);
  const dense = pts.length > 12;
  const steps = dense ? 2 : 6;
  const out: string[] = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const [c0, p0] = pts[k];
    const [c1, p1] = pts[k + 1];
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      out.push(
        `${mixOk(c0, c1, dense ? t : smoothStep(t))} ${(p0 + (p1 - p0) * t).toFixed(2)}%`,
      );
    }
  }
  out.push(`${COLORS.ground} ${pts[pts.length - 1][1]}%`);
  return setBounded(
    horizonBgCache,
    key,
    `linear-gradient(180deg, ${out.join(', ')})`,
    MAX_HORIZON_CACHE,
  );
}

function stops(
  hex: string,
  from: number,
  to: number,
  a0: number,
  a1: number,
): string {
  return Array.from({ length: 9 }, (_, k) => {
    const t = k / 8;
    const w = smoothStep(t);
    return `${rgbaHex(hex, Math.round((a0 + (a1 - a0) * w) * 1000) / 1000)} ${Math.round((from + (to - from) * t) * 100) / 100}%`;
  }).join(', ');
}

export const down = (hex: string, from: number, to: number, a0 = 1, a1 = 0) =>
  `linear-gradient(180deg, ${stops(hex, from, to, a0, a1)})`;

const light = (shape: string, hex: string, a0 = 1, a1 = 0) =>
  `radial-gradient(${shape}, ${stops(hex, 0, 100, a0, a1)})`;

/** Horizontally uniform vertical wash for Calm so Safari's fixed edge strip matches every pixel along y = 0. */
export function calmBgBase(i: number): string {
  const hit = calmBaseCache.get(i);
  if (hit !== undefined) return hit;
  const c = i < 0 ? NEUTRAL : CALM[i];
  return setBounded(
    calmBaseCache,
    i,
    [
      down(c.top, 0, 42, 0.96, 0),
      down(c.mid, 0, GROUND - 2),
      COLORS.ground,
    ].join(','),
    8,
  );
}

/** Diagonal companion wash and glint masked below the top edge strip. */
export function calmAccentBg(i: number): string {
  const hit = calmAccentCache.get(i);
  if (hit !== undefined) return hit;
  const c = i < 0 ? NEUTRAL : CALM[i];
  return setBounded(
    calmAccentCache,
    i,
    [
      light('82% 44% at 88% -4%', c.accent, 0.48, 0),
      'radial-gradient(66% 28% at 96% -2%, rgba(255,255,255,0.24), transparent 72%)',
    ].join(','),
    8,
  );
}

/** Horizontally uniform field wash for Bloom. */
export function bloomFieldBaseBg(i: number): string {
  const hit = bloomBaseCache.get(i);
  if (hit !== undefined) return hit;
  const c = bloomOf(i);
  return setBounded(
    bloomBaseCache,
    i,
    [
      down(c.field, 48, GROUND + 8, 1, 0),
      `linear-gradient(${c.field}, ${c.field}) 0 0 / 100% 48% no-repeat`,
      COLORS.ground,
    ].join(','),
    8,
  );
}

export function bloomHaloBg(i: number): string {
  const hit = bloomHaloCache.get(i);
  if (hit !== undefined) return hit;
  const c = bloomOf(i);
  return setBounded(
    bloomHaloCache,
    i,
    light('84% 40% at 50% 26%', c.halo, 0.95, 0),
    8,
  );
}

export const AURA_H = 62;

export function bloomAuraBg(i: number): string {
  const hit = bloomAuraCache.get(i);
  if (hit !== undefined) return hit;
  const c = bloomOf(i);
  const y = (v: number) => ((v / AURA_H) * 100).toFixed(1) + '%';
  return setBounded(
    bloomAuraCache,
    i,
    [
      light(`36% ${y(18)} at 46% ${y(27)}`, c.core, 1, 0),
      light(`56% ${y(27)} at 58% ${y(24)}`, c.ring, 0.85, 0),
    ].join(','),
    8,
  );
}

function sampleHorizonColor(
  band: number,
  hour: number,
  pct: number,
  lifted: boolean,
): string {
  const pts = horizonPoints(band, quantizeHour(hour));
  const last = pts[pts.length - 1];
  let color: string = COLORS.ground;
  if (pct <= pts[0][1]) {
    color = pts[0][0];
  } else if (pct < last[1]) {
    const dense = pts.length > 12;
    for (let k = 0; k < pts.length - 1; k++) {
      const [c0, p0] = pts[k];
      const [c1, p1] = pts[k + 1];
      if (pct <= p1) {
        const t = p1 > p0 ? (pct - p0) / (p1 - p0) : 0;
        color = mixOk(c0, c1, dense ? t : smoothStep(t));
        break;
      }
    }
  }
  if (!lifted) return color;
  const [from, to] = skyDark(hour, band) ? [20, 34] : [36, 58];
  const fade = smoothAlpha(pct, from, to, 0, 1);
  return fade > 0 ? blendSrgb(color, COLORS.ground, fade) : color;
}

export function sampleSkyColorAt(
  theme: HomeTheme,
  band: number,
  hour: number,
  pct: number,
  lifted = false,
): string {
  const p = Math.min(100, Math.max(0, pct));
  if (theme === 'calm') {
    const c = band < 0 ? NEUTRAL : CALM[band];
    const withMid = blendSrgb(
      COLORS.ground,
      c.mid,
      smoothAlpha(p, 0, GROUND - 2, 1, 0),
    );
    return blendSrgb(withMid, c.top, smoothAlpha(p, 0, 42, 0.96, 0));
  }
  if (theme === 'bloom') {
    const c = bloomOf(band);
    if (p <= 48) return c.field.toLowerCase();
    return blendSrgb(
      COLORS.ground,
      c.field,
      smoothAlpha(p, 48, GROUND + 8, 1, 0),
    );
  }
  return sampleHorizonColor(band, hour, p, lifted).toLowerCase();
}

/** The sky's film grain (Sky.tsx): white noise, mean alpha 0.5, at 5.5% opacity, over the top GROUND% of the sky and faded out over its lower 45%.
 * Safari samples one flat colour from the edge strip, so the strip carries the grain's average lift: no step where the noise begins. */
export const GRAIN_OPACITY = 0.055;
export function grainLift(pct: number): number {
  const full = 0.55 * GROUND;
  const fade =
    pct <= full ? 1 : pct >= GROUND ? 0 : 1 - (pct - full) / (GROUND - full);
  return 0.5 * GRAIN_OPACITY * fade;
}

export interface EdgePaletteInput {
  theme: HomeTheme;
  aqi: number | null;
  hour: number;
  tab: Tab;
  onboarding: boolean;
  scrollY: number;
  heroH: number;
  viewportH: number;
  modalOpen: boolean;
  /** Height of the top edge strip (px). The strip must match the first row of sky below it, not the sky at y = 0. */
  stripH?: number;
  /** How far the sky is lifted (% of its height), live while it animates between tabs. Defaults to the resting lift of `tab`. */
  lift?: number;
  /** 0..1 how much Today's scroll moves the sky (eases with the tab change). Defaults to 1 on Today. */
  gate?: number;
  /** The film grain is painted (it is not in tests or without canvas). */
  grain?: boolean;
}

/**
 * The one palette for the browser's edges: `top` goes to the top strip, html and theme-color; `bottom` to the bottom strip and body.
 * `top` is the colour of the first visible row of the page right under the strip: the sky at its live lift and scroll, plus its grain and,
 * on Today once the hero has gone, the paper fade.
 */
export function resolveEdgePalette(input: EdgePaletteInput): {
  top: string;
  bottom: string;
} {
  const {
    theme,
    aqi,
    hour,
    tab,
    onboarding,
    scrollY,
    heroH,
    viewportH,
    modalOpen,
  } = input;
  const stripH = input.stripH ?? 0;
  const band = aqi == null ? -1 : bandIndex(aqi);
  const restLift = onboarding ? 0 : LIFT[TAB_INDEX[tab]] * GROUND;
  const lift = input.lift ?? restLift;
  const gate = onboarding ? 0 : (input.gate ?? (tab === 'today' ? 1 : 0));
  let top: string;
  if (!onboarding && tab === 'routes') {
    top = MAP_GROUND;
  } else {
    const H = viewportH > 0 ? viewportH : 1;
    const pct = Math.min(
      100,
      Math.max(0, lift + ((stripH + Math.max(0, scrollY) * gate) / H) * 100),
    );
    // Horizon's lower sky settles into the page on Trends and You (HorizonFade).
    let sky = sampleSkyColorAt(
      theme,
      band,
      hour,
      pct,
      !onboarding && theme === 'horizon' && tab !== 'today',
    );
    if (input.grain) sky = blendSrgb(sky, '#ffffff', grainLift(pct));
    // TodayTopFade is solid down to the strip's lower edge, so the row under the strip takes its full opacity.
    const fade = gate * edgeOpacity(scrollY, heroH, 1);
    top = fade > 0 ? blendSrgb(sky, COLORS.ground, fade) : sky;
  }

  const bottom = modalOpen
    ? SHEET.surface.background
    : !onboarding && tab === 'routes'
      ? COLORS.white
      : COLORS.ground;

  if (modalOpen) top = blendSrgb(top, COLORS.ink, 0.2);
  return { top: top.toLowerCase(), bottom: bottom.toLowerCase() };
}

/** The dock's night tone: the band's night zenith and its horizon glow, from the same palette the Horizon sky paints. */
export function dockNight(aqi: number | null): { night: string; glow: string } {
  const c = aqi == null ? HORIZON_NEUTRAL : HORIZON[bandIndex(aqi)];
  return { night: c.night, glow: mixOk(c.nglow, '#FFFFFF', 0.3) };
}

/** Colour for large text on the sky at this AQI and theme. */
export const skyText = (
  aqi: number | null,
  theme: HomeTheme = 'calm',
  hour?: number,
): string => {
  if (
    theme === 'horizon' &&
    hour != null &&
    skyDark(hour, aqi == null ? -1 : bandIndex(aqi))
  )
    return '#FFFFFF';
  void aqi;
  void theme;
  return COLORS.ink;
};

/** Text on a tab that lifts the sky (Trends, You): those show light lower sky / paper at every band. */
export const liftedText = (aqi: number | null, theme: HomeTheme = 'calm') =>
  skyText(aqi, theme);

/** Small text high on the sky (header and hour arc): calm hazardous top stop is dark enough to need white. */
export const arcText = (
  aqi: number | null,
  theme: HomeTheme = 'calm',
  hour?: number,
) =>
  aqi != null && theme === 'calm' && bandIndex(aqi) === 5
    ? '#FFFFFF'
    : skyText(aqi, theme, hour);
