/** The sky behind the home screen. The data is the painting: every look takes the AQI band hue (green safe, yellow warning, orange, red danger, purple, maroon).
 * Three looks, picked in You > Home theme (names and descriptions in themes/copy.ts):
 *  calm: one soft wash of the band colour that eases into the paper.
 *  bloom: an aura of light in three hues opens behind the number (see BLOOM).
 *  horizon: the sky at the horizon; the AQI is the hour, from clear day to last light (see HORIZON).
 * Bands and themes crossfade (opacity only); the whole sky slides up per tab and rides up with Today's scroll. */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_DRAWER, V3, bandIndex, rgbaHex } from './theme';
import { useSkyFollow } from './skyScroll';
import { useHomeTheme, type HomeTheme } from './themes/store';

/** Fraction of the sky hidden per tab index (today, routes, trends, you). */
const LIFT = [0, 1, 0.42, 0.42];
/** Where the ground starts (% of frame). */
const GROUND = 74;
const GRAIN = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.3'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
);

/** Horizon: the sky at the horizon, photographed. A smooth vertical gradient from the upper sky down to a glow on the horizon, and the AQI is the hour:
 * clear day on Good (blue over a fresh green haze), golden hour on Moderate, sunset through the worse bands, last light on Hazardous (slate over
 * plum over an ember line). Every stop above the summary text keeps ink at 4.5:1 or more (lightest top is the deepest at L 0.23).
 * Stops: [colour, % of the frame]; the last fades into the paper. Segments are eased (smoothstep) so no stop shows as a line. */
export const HORIZON: ReadonlyArray<ReadonlyArray<readonly [string, number]>> = [
  [['#9CBDEA', 0], ['#B9D1F1', 18], ['#DAE7F8', 36], ['#EEF5F8', 50], ['#E4F3E7', 60], ['#CDEBD7', 68], ['#BCE4CB', 74], [V3.ground, 86]],
  [['#9DBBE6', 0], ['#BCD0EF', 18], ['#DEE6F5', 36], ['#F5EEE6', 50], ['#FBE5BC', 60], ['#F8D68E', 68], ['#F5C766', 74], [V3.ground, 87]],
  [['#8FA6D4', 0], ['#A8B2DA', 15], ['#C4B8D6', 30], ['#DDBCC4', 42], ['#EDBDA6', 52], ['#F4AC7C', 61], ['#F39456', 69], ['#EF8040', 74], [V3.ground, 88]],
  [['#7F93C4', 0], ['#999CCB', 14], ['#B49EC1', 28], ['#CCA0AF', 40], ['#E09D96', 50], ['#EB8C72', 59], ['#EA7051', 67], ['#E25A3E', 74], [V3.ground, 88]],
  [['#7A7FBE', 0], ['#9284C2', 14], ['#AD89BE', 28], ['#C58DB3', 40], ['#D98EA3', 50], ['#E4898C', 59], ['#E07473', 67], ['#CF5868', 74], [V3.ground, 89]],
  [['#6E86B8', 0], ['#7F87B4', 15], ['#9689AA', 29], ['#AD8A9E', 41], ['#C38A8F', 51], ['#CE7F79', 60], ['#C5655E', 68], ['#A3404C', 75], [V3.ground, 90]],
];
const HORIZON_NEUTRAL: ReadonlyArray<readonly [string, number]> = [['#9CBDEA', 0], ['#BBD2F1', 20], ['#DCE8F8', 40], ['#EDF3FB', 56], ['#E2ECF8', 68], ['#D6E4F5', 74], [V3.ground, 86]];

const hexRgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
function mix(a: string, b: string, t: number) {
  const x = hexRgb(a);
  const y = hexRgb(b);
  return '#' + x.map((v, k) => Math.round(v + (y[k] - v) * t).toString(16).padStart(2, '0')).join('');
}
function horizonBg(i: number) {
  const s = i < 0 ? HORIZON_NEUTRAL : HORIZON[i];
  const out: string[] = [];
  for (let k = 0; k < s.length - 1; k++) {
    const [c0, p0] = s[k];
    const [c1, p1] = s[k + 1];
    for (let j = 0; j < 4; j++) {
      const t = j / 4;
      out.push(`${mix(c0, c1, t * t * (3 - 2 * t))} ${(p0 + (p1 - p0) * t).toFixed(2)}%`);
    }
  }
  out.push(`${s[s.length - 1][0]} ${s[s.length - 1][1]}%`);
  return `linear-gradient(180deg, ${out.join(', ')})`;
}
/** The light gathered on the horizon: a wide, low brightening of the glow colour, so the line reads as light rather than paint. */
function horizonLight(i: number) {
  const s = i < 0 ? HORIZON_NEUTRAL : HORIZON[i];
  const glow = s[s.length - 2][0];
  return light('120% 16% at 50% 73%', glow, 0.55, 0);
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
export const skyText = (aqi: number | null, theme: HomeTheme = 'calm'): string => {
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
export function SkyBackdrop({ theme, band, still = false }: { theme: HomeTheme; band: number; still?: boolean }) {
  const fill = { position: 'absolute', inset: 0 } as const;
  if (theme === 'horizon')
    return (
      <>
        <div style={{ ...fill, background: horizonBg(band) }} />
        <div style={{ ...fill, background: horizonLight(band) }} />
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
          <motion.div key={theme + band} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0, delay: fade.duration } }} transition={fade} style={{ position: 'absolute', inset: 0 }}>
            <SkyBackdrop theme={theme} band={band} />
          </motion.div>
        </AnimatePresence>
        {/* Horizon on Trends and You: the glow would sit behind the chart, so the lower sky settles into the page there. */}
        {theme === 'horizon' && <div style={{ position: 'absolute', inset: 0, opacity: tab === 0 ? 0 : 1, transition: 'opacity 400ms cubic-bezier(0.23,1,0.32,1)', background: down(V3.ground, 36, 58, 0, 1) }} />}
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
export const arcText = (aqi: number | null, theme: HomeTheme = 'calm') => (aqi != null && theme === 'calm' && bandIndex(aqi) === 5 ? '#FFFFFF' : skyText(aqi, theme));
