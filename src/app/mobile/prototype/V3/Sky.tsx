/** The sky behind the home screen. The data is the painting: every look takes the AQI band hue (green safe, yellow warning, orange, red danger, purple, maroon).
 * Three looks, picked in You > Home theme (names and descriptions in themes/copy.ts):
 *  calm: one soft wash of the band colour that eases into the paper.
 *  bloom: an aura of light in three hues opens behind the number (see BLOOM).
 *  horizon: one sky lit by the local hour and coloured by the air (see HORIZON, LIGHT).
 * Bands and themes crossfade (opacity only); the whole sky slides up per tab and rides up with Today's scroll. */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_DRAWER, V3, bandIndex, rgbaHex } from './theme';
import { useSkyFollow } from './skyScroll';
import { useHomeTheme, type HomeTheme } from './themes/store';
import { useSkyHour } from './skyClock';

/** Fraction of the sky hidden per tab index (today, routes, trends, you). */
const LIFT = [0, 1, 0.42, 0.42];
/** Where the ground starts (% of frame). */
const GROUND = 74;
const GRAIN = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.3'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
);

/** Horizon: one sky, lit by the hour, coloured by the air.
 * Colour rules (why it looks the way it does):
 *  - One hue family per screen. The AQI band owns the hue: the zenith is a deep (night) or clear (day) tone related to the band, and the glow on
 *    the horizon is the band's colour as light. Zeniths run teal, navy, indigo, aubergine, violet, wine: cool and clean to warm and toxic.
 *  - Time changes light, never hue: noon is high-key with the glow spread wide; sunrise and golden hour bring an intense low glow; sunset, the
 *    blue hour and night darken the zenith to a deep tone and leave a bright line of light at the horizon.
 *  - Every blend is mixed in OKLab, so dark-to-light passes through a quiet atmospheric neutral instead of sRGB mud.
 *  - Text: the dark-to-light turn finishes above the headline, so the headline and all below sit on light (ink); the hero text above goes white
 *    when the zenith is dark (skyDark picks whichever of ink or white contrasts more). */
export const HORIZON = [
  { day: '#6FB8D6', night: '#041E2A', glow: '#9FE8C8', nglow: '#86DCC4', path: 'hue' },
  { day: '#7FAEE0', night: '#0B1838', glow: '#FCE08C', nglow: '#F4C977', path: 'light' },
  { day: '#8EA6DC', night: '#141641', glow: '#FFBE85', nglow: '#F6A877', path: 'light' },
  { day: '#A59ACB', night: '#20133A', glow: '#FF9F8E', nglow: '#F2907F', path: 'hue' },
  { day: '#A98BCB', night: '#220E36', glow: '#E9A8EA', nglow: '#DC9EE2', path: 'hue' },
  { day: '#B0849A', night: '#260A1C', glow: '#E896AE', nglow: '#E58FA8', path: 'hue' },
] as const;
const HORIZON_NEUTRAL = { day: '#86AEE0', night: '#0B1838', glow: '#CFE0F6', nglow: '#A9C4EE', path: 'hue' } as const;
const PALE = '#F4F6FA';
/** The light through the day: d = how dark the zenith is, i = how intense the glow, s = where the glow starts to rise, p = the horizon line (% of frame). */
const LIGHT = [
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

const hexRgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const toLin = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const toByte = (v: number) => Math.round(Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)) * 255);
function oklab(hex: string): number[] {
  const [r, g, b] = hexRgb(hex).map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromOklab([L, A, B]: number[]): string {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return '#' + rgb.map((v) => toByte(v).toString(16).padStart(2, '0')).join('');
}
/** Perceptual mix (OKLab). */
function mixOk(a: string, b: string, t: number): string {
  const x = oklab(a);
  const y = oklab(b);
  return fromOklab(x.map((v, k) => v + (y[k] - v) * t));
}
const lum = (hex: string) => {
  const [r, g, b] = hexRgb(hex).map(toLin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const smooth = (t: number) => t * t * (3 - 2 * t);

function lightAt(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  let k = 0;
  while (k < LIGHT.length - 2 && LIGHT[k + 1].h <= h) k++;
  const a = LIGHT[k];
  const b = LIGHT[k + 1];
  const t = smooth((h - a.h) / (b.h - a.h));
  const at = (x: number, y: number) => x + (y - x) * t;
  // Twilight turns fast: the zenith is either light (d <= 0.12, ink reads) or dark (d >= 0.78, white reads), never the mid-tone where neither does.
  const raw = at(a.d, b.d);
  const d = raw < 0.45 ? Math.min(raw, 0.12) : Math.max(raw, 0.78);
  // A dark sky keeps its glow low, below the white hero text.
  const dark = d >= 0.78;
  return { d, i: at(a.i, b.i), s: dark ? Math.max(at(a.s, b.s), 34) : at(a.s, b.s), p: dark ? Math.max(at(a.p, b.p), 48) : at(a.p, b.p) };
}
/** The sky's key points for a band at an hour: [colour, % of frame]. */
/** OKLCH from hex: [L, C, h in degrees]. */
function oklch(hex: string): number[] {
  const [L, A, B] = oklab(hex);
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
const fromOklch = (L: number, C: number, h: number) => fromOklab([L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)]);

/** The dark hours, built the way a twilight sky is lit rather than by a straight blend (which dies into grey between navy and a warm glow):
 *  - hue leads, value follows: the colour starts turning toward the glow high in the sky while it is still dark (white text stays readable to ~36%),
 *    and only near the horizon does it lighten;
 *  - the hue travels around the wheel through the in-between colours (navy, indigo, violet, rose, then the glow; or navy, blue, teal for the mint
 *    of clean air), with chroma held up through the middle so there is no grey dead zone;
 *  - the glow is a richer night tone of the band, not a pastel, so dark and light belong to one family. */
function nightPoints(zen: string, glow: string, p: number): Array<readonly [string, number]> {
  const [L0, C0, h0] = oklch(zen);
  const [L1, C1, h1] = oklch(glow);
  // Warm glows go the long way round through violet and rose (the sunset path); the mint and blue of clean air take the short cool path.
  const cool = h1 >= 120 && h1 <= 235;
  const dh = cool ? -((((h0 - h1) % 360) + 360) % 360) : (((h1 - h0) % 360) + 360) % 360;
  const out: Array<readonly [string, number]> = [];
  const N = 16;
  for (let k = 0; k <= N; k++) {
    const t = k / N;
    const L = L0 + (L1 - L0) * t ** 2.6;
    // The hue turns a little ahead of the light, not far ahead: the dark sky stays indigo and violet, and the warm colours arrive with the glow.
    const h = h0 + dh * (1 - (1 - t) ** 1.25);
    const C = Math.min(0.13, C0 + (C1 - C0) * t + 0.028 * Math.sin(Math.PI * t));
    out.push([fromOklch(L, C, h), p * t]);
  }
  return out;
}

/** The dark hours for a warm band whose neighbours on the wheel mean danger (yellow, orange): the colour is the warning, so the path never passes
 * through red or rose. The dark sky stays in the cool night family (navy to twilight blue), crosses at the horizon through a pale, luminous
 * near-white (high-key crossings never turn to mud), and only then warms into the band's glow. */
function nightLightPoints(zen: string, glow: string, p: number): Array<readonly [string, number]> {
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

function horizonPoints(band: number, hour: number): Array<readonly [string, number]> {
  const c = band < 0 ? HORIZON_NEUTRAL : HORIZON[band];
  const k = lightAt(hour);
  const zen = mixOk(c.day, c.night, k.d);
  if (k.d >= 0.78) {
    const glow = mixOk(PALE, c.nglow, Math.max(k.i, 0.85));
    const p = k.p + 2;
    const sky = c.path === 'light' ? nightLightPoints(zen, glow, p) : nightPoints(zen, glow, p);
    return [...sky, ...(c.path === 'light' ? [] : [[glow, p + 10] as const]), [mixOk(glow, PALE, 0.4), 74], [V3.ground, 88]];
  }
  const glow = mixOk(PALE, c.glow, k.i);
  // The brightest light sits on the horizon line itself, a touch whiter than the glow below it.
  const line = mixOk(glow, '#FFFFFF', 0.12 + 0.18 * k.d);
  return [
    [zen, 0],
    [mixOk(zen, glow, 0.06), k.s * 0.6],
    [mixOk(zen, glow, 0.24), k.s],
    [line, k.p],
    [glow, k.p + 10],
    [mixOk(glow, PALE, 0.35), 72],
    [V3.ground, 86],
  ];
}
/** True when white reads better than ink over the upper sky (header, hour arc, number, 'AQI'). Dark hours are always white. */
export function skyDark(hour: number, band = -1): boolean {
  if (lightAt(hour).d >= 0.78) return true;
  const pts = horizonPoints(band, hour);
  const ls = [lum(pts[0][0]), lum(pts[1][0])];
  const white = 1.05 / (Math.max(...ls) + 0.05);
  const ink = (Math.min(...ls) + 0.05) / (lum(V3.ink) + 0.05);
  return white > ink;
}
function horizonBg(band: number, hour: number) {
  const pts = horizonPoints(band, hour);
  // Few key points (day): ease each segment so no stop shows as a line. Many (night, already a smooth curve): blend straight, or every point would flatten into a terrace.
  const dense = pts.length > 12;
  const steps = dense ? 2 : 6;
  const out: string[] = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const [c0, p0] = pts[k];
    const [c1, p1] = pts[k + 1];
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      out.push(`${mixOk(c0, c1, dense ? t : smooth(t))} ${(p0 + (p1 - p0) * t).toFixed(2)}%`);
    }
  }
  out.push(`${V3.ground} ${pts[pts.length - 1][1]}%`);
  return `linear-gradient(180deg, ${out.join(', ')})`;
}

/** Calm and Bloom: band colour (top), analogous companion wash (accent), and luminous lighter tone (mid). */
export const CALM = [
  { top: '#52B497', accent: '#78C7C4', mid: '#CCEBE0', ink: false },
  { top: '#E3BF54', accent: '#F0D57A', mid: '#F8ECC7', ink: true },
  { top: '#E99B5E', accent: '#F2B980', mid: '#FAE0C8', ink: true },
  { top: '#DF7478', accent: '#EA948A', mid: '#F5CBC7', ink: false },
  { top: '#A584D2', accent: '#BDA0DC', mid: '#E2D6F0', ink: false },
  { top: '#6E334E', accent: '#8B4D67', mid: '#DBC0CA', ink: false },
] as const;

/** No reading yet (or a tab that has none): serene neutral blue — never a band colour, so nothing unrated reads as "clean". */
const NEUTRAL = { top: '#6F9BD8', accent: '#99BFE8', mid: '#CFE0F4' };
/** Colour for large text on the sky at this AQI and theme. */
export const skyText = (aqi: number | null, theme: HomeTheme = 'calm', hour?: number): string => {
  // Horizon at a dark hour (night, pre-dawn, sunset, blue hour): white over the upper sky. Only Today and the thumbnails pass the hour.
  if (theme === 'horizon' && hour != null && skyDark(hour, aqi == null ? -1 : bandIndex(aqi))) return '#FFFFFF';
  // Measured (numeral, arc labels and the 'AQI' word on the rendered sky): every theme needs ink at every band (horizon's field is nearly white).
  void aqi;
  void theme;
  return V3.ink;
};

/** Text on a tab that lifts the sky (Trends, You): those show Horizon's lower sky and the page, which are light at every band. */
export const liftedText = (aqi: number | null, theme: HomeTheme = 'calm') => skyText(aqi, theme);

/** Colour stops of `hex` fading from alpha `a0` at `from`% to `a1` at `to`% on a smoothstep: zero slope at both ends, so a wash built on it neither starts nor stops with a visible line. */
function stops(hex: string, from: number, to: number, a0: number, a1: number): string {
  return Array.from({ length: 9 }, (_, k) => {
    const t = k / 8;
    const w = t * t * (3 - 2 * t);
    return `${rgbaHex(hex, Math.round((a0 + (a1 - a0) * w) * 1000) / 1000)} ${Math.round((from + (to - from) * t) * 100) / 100}%`;
  }).join(', ');
}
const down = (hex: string, from: number, to: number, a0 = 1, a1 = 0) => `linear-gradient(180deg, ${stops(hex, from, to, a0, a1)})`;
const light = (shape: string, hex: string, a0 = 1, a1 = 0) => `radial-gradient(${shape}, ${stops(hex, 0, 100, a0, a1)})`;

/** Calm: layered analogous wash. The band colour eases diagonally with a quiet companion hue into its lighter tone and the paper. */
function calmBg(i: number) {
  const c = i < 0 ? NEUTRAL : CALM[i];
  return [
    light('82% 44% at 88% -4%', c.accent, 0.48, 0),
    down(c.top, 0, 42, 0.96, 0),
    down(c.mid, 0, GROUND - 2),
    V3.ground,
  ].join(',');
}
/** Bloom: an aura. A soft light of three hues opens behind the number on a quiet field: core (the band colour, kept light enough for ink on the
 * numeral), a companion ring that leans up and right, and a wide halo, so it reads as light, not a disc. Field fades into the paper.
 * [field, halo, ring, core] per band. */
export const BLOOM = [
  { field: '#E6EEF4', halo: '#DDF0C4', ring: '#79D3CF', core: '#3FC28F' },
  { field: '#EEF0F2', halo: '#FBE6A6', ring: '#FFAF6E', core: '#F7C531' },
  { field: '#F0DDC3', halo: '#F7D07E', ring: '#FF6B66', core: '#FF8A1E' },
  { field: '#E9E1E6', halo: '#F8BC90', ring: '#F27DA2', core: '#F2565C' },
  { field: '#E7E3F0', halo: '#F2B9C8', ring: '#E27CBA', core: '#B67AE2' },
  { field: '#E7DCE0', halo: '#EDBBA9', ring: '#DC7B8B', core: '#CC5A7E' },
] as const;
const BLOOM_NEUTRAL = { field: '#E7EEF7', halo: '#D8E6F8', ring: '#A9C6EE', core: '#7FA6E0' };
const bloomOf = (i: number) => (i < 0 ? BLOOM_NEUTRAL : BLOOM[i]);
function bloomFieldBg(i: number) {
  const c = bloomOf(i);
  return [light('84% 40% at 50% 26%', c.halo, 0.95, 0), down(c.field, 48, GROUND + 8, 1, 0), `linear-gradient(${c.field}, ${c.field}) 0 0 / 100% 48% no-repeat`, V3.ground].join(',');
}
/** Ring and core share one layer covering only the top 62% of the frame (the aura never reaches lower), so there is a single, smaller surface to paint and animate. Positions are in that box. */
const AURA_H = 62;
/** The breathing runs on one shared clock: a new aura layer joins the cycle where the one it crossfades over already is (a negative delay), so the
 * two never sit in different poses mid-fade and nothing restarts or jumps when the band, place or theme changes. */
const BREATH_MS = 14_000;
const bloomPhase = () => `-${Math.round(performance.now() % BREATH_MS)}ms`;
function bloomAuraBg(i: number) {
  const c = bloomOf(i);
  const y = (v: number) => ((v / AURA_H) * 100).toFixed(1) + '%';
  return [light(`36% ${y(18)} at 46% ${y(27)}`, c.core, 1, 0), light(`56% ${y(27)} at 58% ${y(24)}`, c.ring, 0.85, 0)].join(',');
}

/** One backdrop for one band (-1: no reading yet). The full-screen Sky crossfades these; the thumbnails in You > Home theme draw the same code smaller (`still` keeps Bloom from breathing). */
export function SkyBackdrop({ theme, band, still = false, hour }: { theme: HomeTheme; band: number; still?: boolean; hour?: number }) {
  const fill = { position: 'absolute', inset: 0 } as const;
  const now = useSkyHour();
  // Fixed at mount: recomputing it on a re-render would shift the running breath.
  const [phase] = useState(bloomPhase);
  if (theme === 'horizon')
    return (
      <>
        <div style={{ ...fill, background: horizonBg(band, hour ?? now) }} />
      </>
    );
  if (theme === 'bloom') {
    const play = { animationPlayState: 'var(--sky-play, running)' } as const;
    return (
      <>
        <div style={{ ...fill, background: bloomFieldBg(band) }} />
        <div className={still ? undefined : 'v3-bloom'} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: AURA_H + '%', ...play, animationDelay: still ? undefined : phase, background: bloomAuraBg(band) }} />
      </>
    );
  }
  return (
    <>
      <div style={{ ...fill, background: calmBg(band) }} />
      <div style={{ ...fill, background: 'radial-gradient(66% 28% at 96% -2%, rgba(255,255,255,0.24), transparent 72%)' }} />
    </>
  );
}

/** follow: Today is showing, so its scroll drives the sky (see skyScroll.ts). */
export function Sky({ aqi, tab = 0, follow = false }: { aqi: number | null; tab?: number; follow?: boolean }) {
  const theme = useHomeTheme();
  const hour = useSkyHour();
  const { y: scrollY } = useSkyFollow(follow);
  const band = aqi == null ? -1 : bandIndex(aqi);
  // A reading that is there at launch (the cached one) paints the sky at once; only later changes crossfade.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(true), 800);
    return () => window.clearTimeout(id);
  }, []);
  const fade = { duration: settled ? 1.1 : 0, ease: [0.23, 1, 0.32, 1] as const };
  return (
    // --sky-play: the slow drifts stop while another tab covers or lifts the sky.
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: V3.ground, pointerEvents: 'none', ['--sky-play' as string]: tab === 0 ? 'running' : 'paused' }}>
      <motion.div initial={false} animate={{ y: `${-LIFT[tab] * GROUND}%` }} transition={{ duration: 0.4, ease: EASE_DRAWER }} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '100%' }}>
      {/* Today's scroll lifts the sky with the page. Own GPU-isolated wrapper so it never fights the per-tab lift or causes mobile repaint jitter. */}
      <motion.div style={{ position: 'absolute', inset: 0, y: scrollY, willChange: 'transform', backfaceVisibility: 'hidden', contain: 'paint' }}>
        {/* Only the active look is mounted. The incoming look fades in over the outgoing one, which stays fully opaque until it is covered and is then dropped: fading both at once lets the pale ground show through mid-way (measured: up to 25 levels lighter). */}
        <AnimatePresence initial={false}>
          <motion.div key={theme + band + (theme === 'horizon' ? '@' + hour : '')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0, delay: fade.duration } }} transition={fade} style={{ position: 'absolute', inset: 0 }}>
            <SkyBackdrop theme={theme} band={band} />
          </motion.div>
        </AnimatePresence>
        {/* Horizon on Trends and You: the glow would sit behind the chart, so the lower sky settles into the page there. */}
        {theme === 'horizon' && <div style={{ position: 'absolute', inset: 0, opacity: tab === 0 ? 0 : 1, transition: 'opacity 400ms cubic-bezier(0.23,1,0.32,1)', background: skyDark(hour, band) ? down(V3.ground, 20, 34, 0, 1) : down(V3.ground, 36, 58, 0, 1) }} />}
        {theme === 'calm' && <div className="v3-wisp-a" style={{ animationPlayState: 'var(--sky-play, running)', position: 'absolute', left: '-20%', top: '30%', width: '80%', height: 64, background: 'radial-gradient(50% 50% at 50% 50%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 55%, transparent 100%)' }} />}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: GROUND + '%', opacity: 0.055, backgroundImage: `url("data:image/svg+xml,${GRAIN}")`, backgroundSize: '200px 200px', WebkitMaskImage: 'linear-gradient(180deg, #000 55%, transparent)', maskImage: 'linear-gradient(180deg, #000 55%, transparent)' }} />
      </motion.div>
      </motion.div>
    </div>
  );
}

/** Paper fade under the status bar once Today's hero has scrolled off, so content dissolves instead of colliding with the clock. Sits above the tab content, below the dock. */
export function TodayTopFade({ follow }: { follow: boolean }) {
  const { edge } = useSkyFollow(follow);
  return (
    <motion.div
      aria-hidden="true"
      style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 'calc(var(--vw-top) + 20px)', zIndex: 3, pointerEvents: 'none', opacity: edge, background: `linear-gradient(to bottom, ${V3.ground} 0%, ${V3.ground} 55%, ${rgbaHex(V3.ground, 0)} 100%)` }}
    />
  );
}

/** Small text high on the sky (the header and the hour arc): in calm 'hazardous' the top stop is too dark for ink at 15px, so it goes white there (measured). */
export const arcText = (aqi: number | null, theme: HomeTheme = 'calm', hour?: number) => (aqi != null && theme === 'calm' && bandIndex(aqi) === 5 ? '#FFFFFF' : skyText(aqi, theme, hour));
