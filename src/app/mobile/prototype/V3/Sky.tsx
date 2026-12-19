/** The sky behind the home screen. The data is the painting: every look takes the AQI band hue (green safe, yellow warning, orange, red danger, purple, maroon).
 * Three looks, picked in You > Home theme (names and descriptions in themes/copy.ts):
 *  calm: one soft wash of the band colour that eases into the paper.
 *  bloom: the colour gathers along the top edge and a wide light of its lighter tone opens behind the number. Nothing is round or edged.
 *  horizon: wind. Translucent silk ribbons of air edged with hairlines; few, long and calm on clean air, more, crossing, crowded and deeper as it worsens (see WIND).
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

/** Horizon ("wind": Vayu is the wind). Currents of air drawn as silk ribbons: translucent filled bands that swell and pinch as they sweep across the
 * sky, overlapping so the colour deepens where they cross, each edged with a fine hairline. The AQI is the wind's character: on clean air a few long,
 * calm currents run nearly parallel; as it worsens there are more of them, they swing wider, cross each other, crowd toward the horizon and deepen
 * in hue. Static: a handful of paths and gradients, no filters or blur. A vertical mask fades them in under the status bar, eases them behind the
 * headline (ink stays at 4.5:1 or more on every band, measured) and dissolves them into the page.
 * Per band: main hue, companion hue, number of currents, swing, how far they cross, how much they crowd toward the horizon, turbulence, strength. */
export const WIND = [
  { hue: '#1FA67E', mate: '#2AAFB4', n: 4, amp: 18, cross: 0.06, crowd: 1, knot: 0, a: 0.36, tint: '#DFF2EB' },
  { hue: '#E5AC12', mate: '#F28A4E', n: 5, amp: 24, cross: 0.16, crowd: 0.94, knot: 0.1, a: 0.46, tint: '#F8EDCB' },
  { hue: '#EE7630', mate: '#EF5F66', n: 5, amp: 30, cross: 0.28, crowd: 0.88, knot: 0.2, a: 0.4, tint: '#F9E2D2' },
  { hue: '#D8384E', mate: '#E46E92', n: 6, amp: 36, cross: 0.4, crowd: 0.8, knot: 0.3, a: 0.36, tint: '#F7DADE' },
  { hue: '#9150C4', mate: '#C75E98', n: 7, amp: 42, cross: 0.52, crowd: 0.74, knot: 0.42, a: 0.32, tint: '#EEE1F4' },
  { hue: '#842848', mate: '#A8466E', n: 7, amp: 48, cross: 0.64, crowd: 0.68, knot: 0.55, a: 0.32, tint: '#F0DCE3' },
] as const;
const NEUTRAL_WIND = { hue: '#5D86BF', mate: '#7FA8D6', n: 4, amp: 22, cross: 0.1, crowd: 1, knot: 0, a: 0.28, tint: '#E3ECF7' } as const;
type Wind = (typeof WIND)[number] | typeof NEUTRAL_WIND;

/** Where the currents run (viewBox units: 400 wide, 1000 tall = the frame). */
const WIND_TOP = 40;
const WIND_BOTTOM = 700;

/** One current: centre line, swelling thickness, and its two edges. Deterministic sums of sines; x runs past both sides so no end shows. */
function ribbon(k: number, w: Wind) {
  const u = k / (w.n - 1);
  const base = WIND_TOP + (WIND_BOTTOM - WIND_TOP) * u ** w.crowd;
  // Calm air: every current leans the same gentle way. Worse air: they lean against each other and cross.
  const lean = (k % 2 ? -1 : 1) * w.cross * 90 + 30;
  const ph = k * 2.3 + w.cross * k * 1.1;
  const thick = 110 + 50 * Math.sin(k * 1.9 + 1);
  const top: string[] = [];
  const bot: string[] = [];
  const edge: string[] = [];
  for (let x = -30; x <= 430; x += 10) {
    const t = (x / 400) * Math.PI * 2;
    const c = base + lean * (x / 400 - 0.5) + w.amp * (Math.sin(t * 0.9 + ph) + 0.4 * Math.sin(t * 1.7 - ph) + w.knot * 0.7 * Math.sin(t * 3.1 + ph * 1.6));
    // Silk: the band swells and pinches along its length (never quite to nothing).
    const h = Math.abs(thick) * (0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * 1.3 + ph * 0.7)));
    top.push(`${x} ${(c - h / 2).toFixed(1)}`);
    bot.unshift(`${x} ${(c + h / 2).toFixed(1)}`);
    edge.push(`${x} ${(c - h / 2).toFixed(1)}`);
  }
  return { fill: 'M' + top.join('L') + 'L' + bot.join('L') + 'Z', edge: 'M' + edge.join('L'), flip: k % 2 === 1 };
}

function WindArt({ w, lines }: { w: Wind; lines: boolean }) {
  const id = 'wd' + w.hue.slice(1);
  const rs = Array.from({ length: w.n }, (_, k) => ribbon(k, w));
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${w.tint} 0%, ${rgbaHex(w.tint, 0.75)} 40%, ${rgbaHex(w.tint, 0)} ${GROUND}%), ${V3.ground}` }} />
      <svg viewBox="0 0 400 1000" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', opacity: lines ? 1 : 0.55, transition: 'opacity 400ms cubic-bezier(0.23,1,0.32,1)' }}>
        <defs>
          {/* Along each current: clear at the ends, the main hue, then the companion. Alternate currents run the other way. */}
          {[false, true].map((flip) => (
            <linearGradient key={String(flip)} id={id + (flip ? 'b' : 'a')} gradientUnits="userSpaceOnUse" x1={flip ? 400 : 0} x2={flip ? 0 : 400} y1="0" y2="0">
              <stop offset="0" stopColor={w.hue} stopOpacity={w.a * 0.35} />
              <stop offset="0.35" stopColor={w.hue} stopOpacity={w.a} />
              <stop offset="0.75" stopColor={w.mate} stopOpacity={w.a * 0.8} />
              <stop offset="1" stopColor={w.mate} stopOpacity={w.a * 0.3} />
            </linearGradient>
          ))}
          {/* Fade in under the status bar, full behind the numeral, eased off from the 'AQI' word through the headline, dissolved into the page. */}
          <linearGradient id={id + 'm'} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="1000">
            <stop offset="0" stopColor="#fff" stopOpacity="0.25" />
            <stop offset="0.1" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.29" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.34" stopColor="#fff" stopOpacity="0.6" />
            <stop offset="0.62" stopColor="#fff" stopOpacity="0.55" />
            <stop offset={GROUND / 100} stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="1000">
            <rect width="400" height="1000" fill={`url(#${id}m)`} />
          </mask>
        </defs>
        <g mask={`url(#${id})`}>
          {rs.map((r, k) => (
            <path key={'f' + k} d={r.fill} fill={`url(#${id}${r.flip ? 'b' : 'a'})`} />
          ))}
          {rs.map((r, k) => (
            <path key={'e' + k} d={r.edge} fill="none" stroke={r.flip ? w.mate : w.hue} strokeOpacity={Math.min(0.7, w.a * 1.5)} strokeWidth={1.1} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </svg>
    </>
  );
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
export const liftedText = (aqi: number | null, theme: HomeTheme = 'calm') => (theme === 'horizon' ? V3.ink : skyText(aqi, theme));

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
/** Bloom base layer: grounded lighter dome plus deep top cap on Hazardous so white text always stays high-contrast. */
function bloomBaseBg(i: number) {
  const c = i < 0 ? NEUTRAL : CALM[i];
  return i === 5
    ? [down('#5B273F', 0, 42), light('122% 80% at 50% 2%', c.mid), V3.ground].join(',')
    : [light('122% 80% at 50% 2%', c.mid), V3.ground].join(',');
}
/** Bloom primary drifting crown. */
function bloomDomeBg(i: number) {
  const c = i < 0 ? NEUTRAL : CALM[i];
  return i === 5
    ? light('108% 60% at 50% -10%', '#6E334E', 0.96)
    : light('92% 54% at 48% -8%', c.top, 0.94);
}
/** Bloom secondary counter-drifting companion halo. */
function bloomOrbBg(i: number) {
  const c = i < 0 ? NEUTRAL : CALM[i];
  return light('72% 44% at 78% 8%', c.accent, i === 5 ? 0.36 : 0.48, 0);
}

/** One backdrop for one band (-1: no reading yet). The full-screen Sky crossfades these; the thumbnails in You > Home theme draw the same code smaller (`still` keeps Bloom from breathing). */
export function SkyBackdrop({ theme, band, still = false, lowland = true }: { theme: HomeTheme; band: number; still?: boolean; lowland?: boolean }) {
  const fill = { position: 'absolute', inset: 0 } as const;
  if (theme === 'horizon') return <WindArt w={band < 0 ? NEUTRAL_WIND : WIND[band]} lines={lowland} />;
  if (theme === 'bloom') {
    const play = { animationPlayState: 'var(--sky-play, running)' } as const;
    return (
      <>
        <div style={{ ...fill, background: bloomBaseBg(band) }} />
        <div className={still ? undefined : 'v3-bloom'} style={{ ...fill, ...play, inset: '-10%', background: bloomDomeBg(band) }} />
        <div className={still ? undefined : 'v3-bloom-orb'} style={{ ...fill, ...play, inset: '-10%', background: bloomOrbBg(band) }} />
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
            <SkyBackdrop theme={theme} band={band} lowland={tab === 0} />
          </motion.div>
        </AnimatePresence>
        {theme !== 'horizon' && <div className="v3-wisp-a" style={{ animationPlayState: 'var(--sky-play, running)', position: 'absolute', left: '-20%', top: '30%', width: '80%', height: 64, background: 'radial-gradient(50% 50% at 50% 50%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 55%, transparent 100%)' }} />}
        {theme !== 'horizon' && <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: GROUND + '%', opacity: 0.055, backgroundImage: `url("data:image/svg+xml,${GRAIN}")`, backgroundSize: '200px 200px', WebkitMaskImage: 'linear-gradient(180deg, #000 55%, transparent)', maskImage: 'linear-gradient(180deg, #000 55%, transparent)' }} />}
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

/** Small text high on the sky (the header and the hour arc): in calm and bloom 'hazardous' the top stop is too dark for ink at 15px, so it goes white there (measured). */
export const arcText = (aqi: number | null, theme: HomeTheme = 'calm') => (aqi != null && theme !== 'horizon' && bandIndex(aqi) === 5 ? '#FFFFFF' : skyText(aqi, theme));
