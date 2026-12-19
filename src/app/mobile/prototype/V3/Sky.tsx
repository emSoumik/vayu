/** The sky behind the home screen. The data is the painting: every look takes the AQI band hue (green safe, yellow warning, orange, red danger, purple, maroon).
 * Three looks, picked in You > Home theme (names and descriptions in themes/copy.ts):
 *  calm: one soft wash of the band colour that eases into the paper.
 *  bloom: the colour gathers along the top edge and a wide light of its lighter tone opens behind the number. Nothing is round or edged.
 *  horizon: "ichimonji" bokashi. Soft-edged horizontal colour bands with no hard lines (woodblock skies, Pichwai indigo), and a dull lamp-black haze that rises from the ground: its HEIGHT is the band. The sun is off-canvas: only its light falls into the frame.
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
/** Per band: deep zenith, mid-sky, luminous horizon, smoothstep hold depth, haze edge (rises with AQI), harmonious mist tint, atmospheric haze strength, horizon glow, off-canvas light hex & strength, and text ink flag.
 * Analogous hue rotation across zenith → sky → horizon keeps every band atmospheric instead of flat.
 * Measured WCAG contrast: amber and orange carry dark ink (#10162B) with ≥6.3:1; deeper bands carry white (#FFFFFF) with ≥5.0:1 across the header, dial, numeral, and 'AQI' label. */
export const BOKASHI = [
  { ind: '#0F4C5C', top: '#1E7A7E', mid: '#A8E1D6', hold: 44, edge: 60, haze: '20,90,94', a: 0.04, glow: 'rgba(222,255,248,0.46)', sunHex: '#E6FFF7', sun: 0.44, ink: false },
  { ind: '#D9B443', top: '#EED16E', mid: '#FAF1D1', hold: 26, edge: 52, haze: '158,120,24', a: 0.06, glow: 'rgba(255,246,214,0.54)', sunHex: '#FFF6D1', sun: 0.56, ink: true },
  { ind: '#DF8248', top: '#EFA96E', mid: '#FBE0CA', hold: 26, edge: 44, haze: '168,82,36', a: 0.09, glow: 'rgba(255,228,198,0.5)', sunHex: '#FFDFBA', sun: 0.5, ink: true },
  { ind: '#6E1D38', top: '#A3384B', mid: '#EAB4B6', hold: 42, edge: 34, haze: '104,26,50', a: 0.12, glow: 'rgba(255,214,210,0.36)', sunHex: '#FFC8BE', sun: 0.34, ink: false },
  { ind: '#2D1E5F', top: '#5E4196', mid: '#CDBBE6', hold: 42, edge: 24, haze: '56,34,104', a: 0.14, glow: 'rgba(232,218,255,0.28)', sunHex: '#E2D0FF', sun: 0.28, ink: false },
  { ind: '#270D1D', top: '#5D213B', mid: '#CFAEB8', hold: 42, edge: 16, haze: '48,18,32', a: 0.14, glow: 'rgba(240,196,208,0.22)', sunHex: '#F0B2C0', sun: 0.22, ink: false },
] as const;

const NEUTRAL_BOKASHI = { ind: '#5580B8', top: '#8AB1DF', mid: '#D9E6F6', hold: 26, edge: 54, haze: '68,98,148', a: 0.06, glow: 'rgba(238,246,255,0.5)', sunHex: '#EEF6FF', sun: 0.46, ink: true } as const;
type BokashiBand = (typeof BOKASHI)[number] | typeof NEUTRAL_BOKASHI;

const GRAIN = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.3'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
);

/**
 * Single-layer seamless ichimonji bokashi: pure soft-edged horizontal strata with zero hard lines or shapes.
 * Zenith cap → held hero sky → luminous horizon light band → soft rising haze (height = AQI band) → smoothstep fade into ground paper.
 */
function horizonBg(b: BokashiBand) {
  const zenithEnd = Math.min(28, Math.round(b.hold * 0.64));
  const topFadeStart = Math.max(14, b.hold - 12);
  const topFadeEnd = Math.min(GROUND - 6, b.hold + 22);
  const glowAt = Math.min(GROUND - 12, b.edge);
  return [
    light('76% 44% at 94% -8%', b.sunHex, b.sun * 0.9, 0),
    light('120% 20% at 50% ' + glowAt + '%', b.sunHex, b.sun * 0.28, 0),
    down(b.ind, 0, zenithEnd, 0.92, 0),
    `linear-gradient(180deg, ${b.top} 0%, ${b.top} ${topFadeStart}%, ${stops(b.top, topFadeStart, topFadeEnd, 1, 0)})`,
    down(b.mid, Math.max(b.hold - 4, 34), GROUND, 0.96, 0),
    V3.ground,
  ].join(',');
}

const mixHex = (a: string, b: string, t: number) => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('');
};
/** Ridge heights (viewBox units, 0 = top of the strip) for the five layers, far to near, plus how much each one's shape wanders. */
const RIDGES = [
  { y: 30, amp: 9, f: 1.3, ph: 0.4 },
  { y: 44, amp: 12, f: 1.9, ph: 2.1 },
  { y: 58, amp: 13, f: 1.5, ph: 4.0 },
  { y: 72, amp: 12, f: 2.4, ph: 1.2 },
  { y: 88, amp: 9, f: 1.7, ph: 3.3 },
] as const;
const ridgePath = (r: (typeof RIDGES)[number]) => {
  const pts = Array.from({ length: 41 }, (_, k) => {
    const x = k * 10;
    const u = (x / 400) * Math.PI * 2;
    const y = r.y - r.amp * (0.55 * Math.sin(u * r.f + r.ph) + 0.3 * Math.sin(u * r.f * 2.3 + r.ph * 1.7) + 0.15 * Math.sin(u * r.f * 4.1 + r.ph * 0.6));
    return `${x},${y.toFixed(1)}`;
  });
  return `M0,120 L${pts.join(' L')} L400,120 Z`;
};
/** Five receding ridges, flat colour and a crisp edge, each paler and hazier the further it is. AQI sets how many you can still see: on a clean day all five stand apart; as the air worsens the far ridges dissolve into the sky first, until only the nearest is left. The nearest is the paper itself, so the page rises out of the land. */
function Ridges({ b, band }: { b: BokashiBand; band: number }) {
  const fog = band < 0 ? 0.3 : [0.04, 0.22, 0.42, 0.62, 0.8, 0.95][band];
  const sky = mixHex(b.mid, '#FFFFFF', 0.25);
  return (
    <svg viewBox="0 0 400 120" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, top: '57%', height: GROUND - 57 + '%', width: '100%' }}>
      {RIDGES.map((r, i) => {
        const depth = i / (RIDGES.length - 1);
        const own = mixHex(b.mid, b.ind, 0.05 + depth * 0.24);
        const reach = 1 - depth * 0.85;
        const hazed = Math.min(1, fog * (0.55 + reach * 1.1));
        const fill = i === RIDGES.length - 1 ? V3.ground : mixHex(own, sky, hazed);
        return <path key={i} d={ridgePath(r)} fill={fill} />;
      })}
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
  // Measured (numeral, arc labels and the 'AQI' word on the rendered sky): calm and bloom need ink at every band; horizon goes white on its deep bands.
  const ink = theme === 'horizon' ? BOKASHI[b].ink : true;
  return ink ? V3.ink : '#FFFFFF';
};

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
  if (theme === 'horizon') {
    const b: BokashiBand = band < 0 ? NEUTRAL_BOKASHI : BOKASHI[band];
    return (
      <>
        <div style={{ ...fill, background: horizonBg(b) }} />
        <motion.div initial={false} animate={{ opacity: lowland ? 1 : 0 }} transition={{ duration: 0.4 }} style={{ ...fill }}>
          <Ridges b={b} band={band} />
        </motion.div>
      </>
    );
  }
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
        <div className="v3-wisp-a" style={{ animationPlayState: 'var(--sky-play, running)', position: 'absolute', left: '-20%', top: '30%', width: '80%', height: 64, background: 'radial-gradient(50% 50% at 50% 50%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 55%, transparent 100%)' }} />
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

/** Small text high on the sky (the header and the hour arc): in calm and bloom 'hazardous' the top stop is too dark for ink at 15px, so it goes white there (measured). */
export const arcText = (aqi: number | null, theme: HomeTheme = 'calm') => (aqi != null && theme !== 'horizon' && bandIndex(aqi) === 5 ? '#FFFFFF' : skyText(aqi, theme));
