/** The sky behind the home screen. The data is the painting: every look takes the AQI band hue (green safe, yellow warning, orange, red danger, purple, maroon).
 * Three looks, picked in You > Home theme (names and descriptions in themes/copy.ts):
 *  calm: one soft wash of the band colour that eases into the paper.
 *  bloom: the colour gathers along the top edge and a wide light of its lighter tone opens behind the number. Nothing is round or edged.
 *  horizon: abstract and flat. Crisp strata step down to one straight horizon line and the land steps up from the page in shallow arcs; the height of the coloured haze is the band (see STRATA).
 * Bands and themes crossfade (opacity only); the whole sky slides up per tab and rides up with Today's scroll. */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_DRAWER, V3, bandIndex, rgbaHex } from './theme';
import { useSkyFollow } from './skyScroll';
import { useHomeTheme, type HomeTheme } from './themes/store';

/** Fraction of the sky hidden per tab index (today, routes, trends, you). */
const LIFT = [0, 1, 0.42, 0.42];
/** Horizon lifts further, so a lifted tab shows only its light strata just above the line (dark ink reads there at every band). */
const LIFT_HORIZON = [0, 1, 0.5, 0.5];
/** Where the ground starts (% of frame). */
const GROUND = 74;
const GRAIN = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.3'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
);

/** Horizon: an abstract stepped horizon. Flat strata with crisp edges, no blur and no gradients: the sky steps down to one straight horizon line, the land steps up from the paper in shallow arcs.
 * The AQI is the height of the coloured haze. On clean air only a thin band of colour sits on the horizon under a clear pale sky; each band worse adds a stratum and lifts the haze, until on the deep bands it fills the sky from the top (and the top text turns white).
 * Per band: sky top, the haze stratum nearest the horizon, where the haze starts (% of frame), the land stratum nearest the horizon and the one nearest the page, and whether the top text is ink.
 * Measured: every land colour is at least 4.9:1 against ink (the headline, summary and actions sit on the land); the deep skies keep white at 4.5:1 or more down to the 'AQI' word. */
export const STRATA = [
  { sky: '#E8F2F1', haze: '#A7DCC9', from: 40.5, near: '#5FB59B', far: '#D3EDE3', ink: true },
  { sky: '#EFF0F0', haze: '#F3D57C', from: 37, near: '#E0B53E', far: '#F6E8BC', ink: true },
  { sky: '#F3EDEA', haze: '#F5BC8E', from: 18, near: '#D97C45', far: '#F9DECA', ink: true },
  { sky: '#6E1F3A', haze: '#F2BDB6', from: 0, near: '#D98389', far: '#F7DEDC', ink: false },
  { sky: '#2B1F5E', haze: '#E2D5F4', from: 0, near: '#A58ED6', far: '#EBE3F7', ink: false },
  { sky: '#2A0E1F', haze: '#E7C8D0', from: 0, near: '#B88497', far: '#F1E2E6', ink: false },
] as const;
const NEUTRAL_STRATA = { sky: '#E6EDF6', haze: '#C3D6EE', from: 37, near: '#86A9D8', far: '#DCE7F5', ink: true } as const;
type Strata = (typeof STRATA)[number] | typeof NEUTRAL_STRATA;

/** The straight horizon line (% of frame): between the band chip and the headline. */
const HORIZON = 45;
/** Land strata tops (% of frame), far to near, and how high each edge arches in the middle. The last one is the page itself. Nearer strata are taller and more curved: depth without a single soft edge. */
const LAND = [
  { y: HORIZON, arch: 0 },
  { y: 51, arch: 1 },
  { y: 58.5, arch: 1.8 },
  { y: 67.5, arch: 2.8 },
] as const;

const mixHex = (a: string, b: string, t: number) => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('');
};

/** Where the sky strata change (% of frame). Every edge falls in a gap in the text: under the hour row (18), under the 'AQI' word (37), around the band chip (40.5, 43). The numeral sits on one flat plate. */
const EDGES = [18, 37, 40.5, 43] as const;
/** Sky strata down to the horizon, stepping from the sky colour to the haze. Clean air: the haze is a thin band at the horizon; worse air starts it higher. */
function skySteps(s: Strata): { y: number; h: number; fill: string }[] {
  const tops = s.from === 0 ? [0, ...EDGES] : EDGES.filter((e) => e >= s.from);
  const n = tops.length;
  return tops.map((y, k) => {
    // Deep skies stay dark under the white numeral and open into the glow only near the line; light skies step evenly.
    const t = s.from === 0 ? (k === 0 ? 0 : 0.14 + 0.86 * ((k - 1) / (n - 2)) ** 1.3) : (k + 1) / n;
    return { y, h: (tops[k + 1] ?? HORIZON) - y, fill: mixHex(s.sky, s.haze, t) };
  });
}

/** One static svg: flat sky, sky strata, land strata, the page. No filters, no gradients. Stretched to the frame (the arcs are drawn in frame units). */
function HorizonArt({ s, land }: { s: Strata; land: boolean }) {
  const steps = skySteps(s);
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
      <rect x="0" y="0" width="100" height={HORIZON} fill={s.sky} />
      {steps.map((st, k) => (
        <rect key={k} x="0" y={st.y} width="100" height={st.h + 0.05} fill={st.fill} />
      ))}
      <rect x="0" y={HORIZON} width="100" height={100 - HORIZON} fill={V3.ground} />
      <g style={{ opacity: land ? 1 : 0, transition: 'opacity 400ms cubic-bezier(0.23,1,0.32,1)' }}>
        {LAND.map((l, k) => {
          const last = k === LAND.length - 1;
          const fill = last ? V3.ground : mixHex(s.near, s.far, k / (LAND.length - 2));
          return <path key={k} d={`M0 ${l.y + l.arch / 2}Q50 ${l.y - l.arch * 1.5} 100 ${l.y + l.arch / 2}V100H0Z`} fill={fill} />;
        })}
      </g>
    </svg>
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
export const skyText = (aqi: number | null, theme: HomeTheme = 'calm') => {
  if (aqi == null) return V3.ink;
  const b = bandIndex(aqi);
  // Measured (numeral, arc labels and the 'AQI' word on the rendered sky): calm and bloom need ink at every band; horizon goes white where the haze fills its sky.
  const ink = theme === 'horizon' ? STRATA[b].ink : true;
  return ink ? V3.ink : '#FFFFFF';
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
  if (theme === 'horizon') return <HorizonArt s={band < 0 ? NEUTRAL_STRATA : STRATA[band]} land={lowland} />;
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
      <motion.div initial={false} animate={{ y: `${-(theme === 'horizon' ? LIFT_HORIZON : LIFT)[tab] * GROUND}%` }} transition={{ duration: 0.4, ease: EASE_DRAWER }} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '100%' }}>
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
