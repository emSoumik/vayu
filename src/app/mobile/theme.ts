/** "Sky" design tokens. Light-mode frosted glass over a grainy, AQI-tinted aurora. */
import type { CSSProperties } from 'react';
import type { Lang } from '../i18n/useI18n';

export const COLORS = {
  ground: '#F3F5F9',
  periwinkle: '#BFCBFF',
  sky: '#7DB5F0',
  lilac: '#D9CCFA',
  ink: '#10162B',
  /** Secondary text: 5.3:1 on the sky tint behind the headers, 6.8:1 on the paper. */
  ink2: 'rgba(16,22,43,0.72)',
  /** Tertiary text and placeholders: 4.5:1 on the sky tint, 5.6:1 on the paper and on white. Never lighter. */
  ink3: 'rgba(16,22,43,0.66)',
  hairline: 'rgba(16,22,43,0.08)',
  accent: '#2F6FDB',
  white: '#FFFFFF',
} as const;

/** Moodboard palette: small fills only (chips, tints). */
export const PAL = {
  lime: 'rgba(200,237,176,0.85)',
  cream: 'rgba(255,248,208,0.9)',
  pink: 'rgba(240,191,245,0.8)',
} as const;

/** Every enter and every exit (exits run ~60% of the enter time). No ease-in. */
export const EASE = [0.23, 1, 0.32, 1] as const;
/** On-screen moves (sky height, arc shift). */
export const EASE_INOUT = [0.77, 0, 0.175, 1] as const;
/** Sheets and trays (iOS drawer curve). */
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;
/** Durations (s). */
export const DUR = {
  press: 0.12,
  swapIn: 0.22,
  swapOut: 0.14,
  tabIn: 0.28,
  tabOut: 0.16,
  section: 0.24,
  stagger: 0.04,
  roll: 0.6,
  sheetIn: 0.28,
  sheetOut: 0.2,
  /** A sheet growing out of the line that opens it, and folding back. */
  morphIn: 0.46,
  morphOut: 0.26,
  sky: 0.6,
} as const;
/** Press feedback scale for every pressable (Emil rule: always 0.96, including wide rows — decided; no PRESS_WIDE). */
export const PRESS = 0.96;
/** Spacing scale (px). Use these, nothing in between. */
export const SP = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  page: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;
/** Horizontal screen padding. */
export const PAGE_X = 20;
/** Radii. Inner = outer - padding (card 24 padded 16 => inner 8; tile 20). */
export const RADIUS = {
  tile: 20,
  card: 24,
  inner: 12,
  control: 20,
  sheet: 32,
  pill: 999,
} as const;
/** Bottom clearance for every scrolling tab: dock (64) + bottom offset (26) + gap (22). */
export const DOCK_INSET = 112;
/** Type scale (px). All sans. */
export const TYPE = {
  hero: 112,
  title: 30,
  numL: 28,
  section: 18,
  bodyL: 17,
  body: 15,
  caption: 13,
  micro: 11,
} as const;
/** Indicators (segmented thumb, arc, dock capsule). */
export const SPRING = { type: 'spring', duration: 0.28, bounce: 0 } as const;
export const SPRING_SOFT = {
  type: 'spring',
  duration: 0.5,
  bounce: 0.12,
} as const;

/** Layering scale shared across shell, sheets, dock, and transient notices. */
export const Z = {
  scrim: 1,
  content: 2,
  topFade: 3,
  mapBadge: 5,
  sheet: 30,
  dock: 40,
  preview: 41,
  tray: 60,
  search: 70,
  toast: 80,
  syncPill: 82,
} as const;

/** Sky per AQI band: clean air is clear blue; pollution adds haze (greys the blue, milky veil, dims the sun). Never orange/pink. */
export const SKY = [
  { top: '#2D7BE5', mid: '#78B2F1', haze: 0, sun: 1 },
  { top: '#3A82D8', mid: '#88B6E8', haze: 0.16, sun: 0.85 },
  { top: '#5A8CC6', mid: '#A3BDDB', haze: 0.3, sun: 0.65 },
  { top: '#738EB2', mid: '#B3C1D3', haze: 0.42, sun: 0.45 },
  { top: '#7C82A3', mid: '#B9B7C9', haze: 0.52, sun: 0.3 },
  { top: '#716B86', mid: '#AFA7B6', haze: 0.62, sun: 0.2 },
] as const;
/** The 6-band AQI strip (AqiScale). */
export const AQI_STRIP = [
  '#5BC98A',
  '#E9D45A',
  '#F2A14B',
  '#E8615A',
  '#A35BC4',
  '#7A2E45',
] as const;

/** The level pill and its face, one entry per AQI band: pill fill, text and features, and the light at the top of the face. */
export const BAND_PILL = [
  { tint: '#D9F7E5', ink: '#0E5232', light: '#A5EDC2' },
  { tint: '#FFF6CC', ink: '#5C4600', light: '#FBEB9A' },
  { tint: '#FFE7CC', ink: '#733C00', light: '#FFCF94' },
  { tint: '#FFDCD7', ink: '#86190F', light: '#FFA79B' },
  { tint: '#F0DDF8', ink: '#561F72', light: '#D3A0EA' },
  { tint: '#F0D3DC', ink: '#5E1730', light: '#B4637E' },
] as const;

/** One lower bloom per AQI band: [primary, secondary]. */
export const BANDS = [
  { key: 'good', a: '#9FE3C9', b: '#E6F6B8' },
  { key: 'moderate', a: '#FFE29A', b: '#FFD6B8' },
  { key: 'sensitive', a: '#FFC9A8', b: '#F7B6CF' },
  { key: 'unhealthy', a: '#FF9F9A', b: '#F3A6C8' },
  { key: 'veryUnhealthy', a: '#C9A0E0', b: '#E8A0C0' },
  { key: 'hazardous', a: '#B88CA8', b: '#D9A0B0' },
] as const;

export function bandIndex(aqi: number | null): number {
  if (aqi == null) return 0;
  if (aqi <= 50) return 0;
  if (aqi <= 100) return 1;
  if (aqi <= 150) return 2;
  if (aqi <= 200) return 3;
  if (aqi <= 300) return 4;
  return 5;
}

export const GLASS = {
  background: 'rgba(255,255,255,0.72)',
  backdropFilter: 'blur(24px) saturate(1.6)',
  WebkitBackdropFilter: 'blur(24px) saturate(1.6)',
  border: '1px solid rgba(255,255,255,0.9)',
  boxShadow:
    '0 1px 2px rgba(16,22,43,0.04), 0 8px 24px -12px rgba(30,60,120,0.18)',
} as const;
/** Glass that sits on the blue sky (tiles, pills over the sky). */
export const SKY_GLASS = {
  background: 'rgba(255,255,255,0.52)',
  backdropFilter: 'blur(20px) saturate(1.4)',
  WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
  border: '1px solid rgba(255,255,255,0.6)',
  boxShadow:
    'inset 0 1px 0 rgba(255,255,255,0.55), 0 8px 24px -14px rgba(20,50,110,0.25)',
} as const;

/** Plain fill for chips and rows that sit inside a glass panel (nested backdrop-filter would not blur). */
export const INNER_FILL = 'rgba(16,22,43,0.04)';

export const FONT_LINK =
  'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Noto+Sans+Devanagari:wght@400;500;600&display=swap';

export const DISPLAY_FAMILY =
  "'Geist','Geist Fallback','Noto Sans Devanagari',system-ui,sans-serif";
export const BODY_FAMILY =
  "'Geist','Geist Fallback','Noto Sans Devanagari',system-ui,sans-serif";

/** Display text (titles, hero numbers, section heads): sans, semibold, tracked tight. Indic gets more leading, no tracking. */
export function displayStyle(
  lang: Lang,
  size: number,
  weight = 600,
): CSSProperties {
  const tight = size >= 60 ? -0.05 : size >= 26 ? -0.025 : -0.015;
  return {
    fontFamily: DISPLAY_FAMILY,
    fontStyle: 'normal',
    fontWeight: weight,
    fontSize: size,
    lineHeight: size >= 60 ? 1 : lang === 'en' ? 1.2 : 1.4,
    color: COLORS.ink,
    letterSpacing: lang === 'en' || size >= 60 ? `${tight}em` : 0,
    fontVariantNumeric: 'tabular-nums',
  };
}

export function bodyStyle(lang: Lang, size = 15): CSSProperties {
  return {
    fontFamily: BODY_FAMILY,
    fontSize: size,
    lineHeight: lang === 'en' ? 1.5 : 1.65,
    color: COLORS.ink,
    fontVariantNumeric: 'tabular-nums',
  };
}

export function ensureFonts() {
  if (typeof document === 'undefined' || document.getElementById('vayu-fonts'))
    return;
  // index.html already links a sheet with these faces; a second request would only repeat it.
  if (
    document.querySelector(
      'link[rel="stylesheet"][href*="fonts.googleapis.com"][href*="family=Geist"]',
    )
  )
    return;
  const link = document.createElement('link');
  link.id = 'vayu-fonts';
  link.rel = 'stylesheet';
  link.href = FONT_LINK;
  document.head.appendChild(link);
}

export const rgbaHex = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Transition for every whileTap press: short, no spring overshoot. */
export const PRESS_T = { duration: DUR.press, ease: EASE } as const;

/** One surface for every sheet (Tray layers and the Routes results sheet). No backdrop blur: at this alpha it is invisible and it repaints moving layers. */
export const SHEET = {
  surface: {
    background: '#F8F9FC',
    border: '1px solid rgba(255,255,255,0.9)',
    borderBottom: 'none',
    borderRadius: '32px 32px 0 0',
    boxShadow:
      'inset 0 1px 0 rgba(255,255,255,0.9), 0 -12px 40px -12px rgba(30,60,120,0.26)',
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 999,
    background: 'rgba(16,22,43,0.18)',
  },
  handleZone: 24,
  padX: 20,
  titleSize: 20,
} as const;
