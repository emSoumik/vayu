/** The sky behind the home screen. The data is the painting: every look takes the AQI band hue (green safe, yellow warning, orange, red danger, purple, maroon).
 * Three looks, picked in You > Home theme (names and descriptions in themes/copy.ts):
 *  calm: one soft wash of the band colour that eases into the paper.
 *  bloom: an aura of light in three hues opens behind the number (see BLOOM).
 *  horizon: the real sky of the hour at the place, with the air as a band-coloured haze rising from the horizon (see HOURS, HAZE).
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

/** Horizon: the real sky of the hour at the place, and the air is the haze in it.
 * The sky follows the local time through the day: a near-black navy night with an electric-blue glow low down, an indigo pre-dawn, a peach
 * sunrise, clear morning blue, a deep noon blue, golden afternoon, a violet-to-ember sunset, and the blue hour. Scrubbing the hour arc scrubs the sky.
 * The AQI is drawn as pollution really draws a sky: a haze of the band colour rising from the horizon, higher and thicker as the air worsens,
 * and a dull veil over the zenith. Hero text goes white on the dark hours (see skyDark); everything below the headline sits on the light
 * glow, so it stays ink at every hour (lightest pairs checked at 4.5:1 for small text, 3:1 for the headline).
 * Stops sit at HZ_AT (% of the frame); the last colour holds to 72% and fades into the paper by 86%. */
const HZ_AT = [0, 18, 32, 42, 52, 64] as const;
const NIGHT = ['#050B1E', '#0A1838', '#15306A', '#4A78C2', '#8CB2EA', '#B8D0F2'];
export const HOURS: ReadonlyArray<{ h: number; c: readonly string[] }> = [
  { h: 0, c: NIGHT },
  { h: 3.5, c: NIGHT },
  { h: 5, c: ['#0C1330', '#1D2558', '#3D3F84', '#8A6A9E', '#D99A9E', '#F4C9B4'] },
  { h: 6.25, c: ['#5F7FBF', '#8A92C6', '#C59DBC', '#EBA28E', '#F8BC84', '#FCDDB8'] },
  { h: 8, c: ['#5E8ED6', '#86A9E0', '#B5C7E8', '#E3DCE0', '#F7DCC0', '#FBEBD8'] },
  { h: 11, c: ['#3D89E3', '#5E9EE8', '#8CBAEE', '#BCD6F3', '#E0ECF8', '#F0F5FA'] },
  { h: 14.5, c: ['#3D89E3', '#5E9EE8', '#8CBAEE', '#BCD6F3', '#E0ECF8', '#F0F5FA'] },
  { h: 16, c: ['#4A86D2', '#6E9BD8', '#9DB6DE', '#CFCFD8', '#F0D6B8', '#F8E6CE'] },
  { h: 17.5, c: ['#6886C4', '#8F94C8', '#C79BB6', '#F0A088', '#F9B572', '#FCD7A6'] },
  { h: 18.5, c: ['#2A3470', '#4C4A8C', '#84548C', '#E2787A', '#F79A5E', '#FBC88E'] },
  { h: 19.5, c: ['#101A44', '#1F2E68', '#3A4C92', '#7A6FAA', '#C98FA8', '#EEC3B8'] },
  { h: 21, c: NIGHT },
  { h: 24, c: NIGHT },
];
/** Per band: haze hue, how high it climbs (% of the frame), its strength at the horizon, and the dull veil over the zenith. */
export const HAZE = [
  { hue: '#3FBF8F', reach: 56, a: 0.5, veil: 0 },
  { hue: '#F2C230', reach: 50, a: 0.6, veil: 0.05 },
  { hue: '#F58A3A', reach: 44, a: 0.66, veil: 0.1 },
  { hue: '#E8434E', reach: 38, a: 0.7, veil: 0.15 },
  { hue: '#A35FD6', reach: 32, a: 0.74, veil: 0.2 },
  { hue: '#B03A62', reach: 26, a: 0.78, veil: 0.26 },
] as const;

const hexRgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
function mix(a: string, b: string, t: number) {
  const x = hexRgb(a);
  const y = hexRgb(b);
  return '#' + x.map((v, k) => Math.round(v + (y[k] - v) * t).toString(16).padStart(2, '0')).join('');
}
const lum = (hex: string) => {
  const [r, g, b] = hexRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The six sky stops at this hour, blended between the two nearest keyframes. */
export function skyAt(hour: number): string[] {
  const h = ((hour % 24) + 24) % 24;
  let k = 0;
  while (k < HOURS.length - 2 && HOURS[k + 1].h <= h) k++;
  const a = HOURS[k];
  const b = HOURS[k + 1];
  const t = smooth((h - a.h) / (b.h - a.h));
  return a.c.map((c, i) => mix(c, b.c[i], t));
}
/** True when the upper sky (header, hour arc, number, 'AQI') is too dark for ink at this hour. */
export const skyDark = (hour: number) => {
  const c = skyAt(hour);
  return (lum(c[0]) + lum(c[1]) + lum(c[2])) / 3 < 0.19;
};

function horizonBg(hour: number) {
  const c = skyAt(hour);
  const pts: Array<readonly [string, number]> = [...c.map((x, i) => [x, HZ_AT[i]] as const), [c[5], 72], [V3.ground, 86]];
  const out: string[] = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const [c0, p0] = pts[k];
    const [c1, p1] = pts[k + 1];
    for (let j = 0; j < 4; j++) {
      const t = j / 4;
      out.push(`${mix(c0, c1, smooth(t))} ${(p0 + (p1 - p0) * t).toFixed(2)}%`);
    }
  }
  out.push(`${V3.ground} 86%`);
  return `linear-gradient(180deg, ${out.join(', ')})`;
}
/** The air: band-coloured haze rising from the horizon, plus a dull veil over the zenith on worse air. */
function hazeBg(band: number) {
  if (band < 0) return 'none';
  const z = HAZE[band];
  const hue = mix(z.hue, '#FFFFFF', 0.15);
  const mid = (z.reach + 64) / 2;
  const layers = [`linear-gradient(180deg, ${rgbaHex(hue, 0)} ${z.reach}%, ${rgbaHex(hue, z.a * 0.45)} ${mid}%, ${rgbaHex(hue, z.a)} 64%, ${rgbaHex(hue, z.a * 0.7)} 74%, ${rgbaHex(hue, 0)} 86%)`];
  if (z.veil) layers.push(down('#7A6E6A', 0, 60, z.veil, 0));
  return layers.join(',');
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
  if (theme === 'horizon' && hour != null && skyDark(hour)) return '#FFFFFF';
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
function bloomRingBg(i: number) {
  return light('56% 27% at 58% 24%', bloomOf(i).ring, 0.85, 0);
}
function bloomCoreBg(i: number) {
  return light('36% 18% at 46% 27%', bloomOf(i).core, 1, 0);
}

/** One backdrop for one band (-1: no reading yet). The full-screen Sky crossfades these; the thumbnails in You > Home theme draw the same code smaller (`still` keeps Bloom from breathing). */
export function SkyBackdrop({ theme, band, still = false, hour }: { theme: HomeTheme; band: number; still?: boolean; hour?: number }) {
  const fill = { position: 'absolute', inset: 0 } as const;
  const now = useSkyHour();
  if (theme === 'horizon')
    return (
      <>
        <div style={{ ...fill, background: horizonBg(hour ?? now) }} />
        <div style={{ ...fill, background: hazeBg(band) }} />
      </>
    );
  if (theme === 'bloom') {
    const play = { animationPlayState: 'var(--sky-play, running)' } as const;
    return (
      <>
        <div style={{ ...fill, background: bloomFieldBg(band) }} />
        <div className={still ? undefined : 'v3-bloom-orb'} style={{ ...fill, ...play, background: bloomRingBg(band) }} />
        <div className={still ? undefined : 'v3-bloom'} style={{ ...fill, ...play, background: bloomCoreBg(band) }} />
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
        {theme === 'horizon' && <div style={{ position: 'absolute', inset: 0, opacity: tab === 0 ? 0 : 1, transition: 'opacity 400ms cubic-bezier(0.23,1,0.32,1)', background: skyDark(hour) ? down(V3.ground, 20, 34, 0, 1) : down(V3.ground, 36, 58, 0, 1) }} />}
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
