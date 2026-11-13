export type ThemeName = 'day' | 'night';
export type PigmentName =
  | 'neel'
  | 'neem'
  | 'haldi'
  | 'kesar'
  | 'sindoor'
  | 'rani'
  | 'mor'
  | 'jamun'
  | 'manjistha'
  | 'sona';

/** Same pigments as the phone UI (docs/design/INDIC_THEME.md). */
export const PIGMENTS: Record<PigmentName, string> = {
  neel: '#2F3FBF',
  neem: '#22A04B',
  haldi: '#F5B700',
  kesar: '#FF8A00',
  sindoor: '#E0301E',
  rani: '#E3197E',
  mor: '#00A39A',
  jamun: '#7A2F9A',
  manjistha: '#7A1F3D',
  sona: '#C9971C',
};

/* ── colour helpers ───────────────────────────────────────────────────── */
const toRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const mix = (a: string, b: string, t: number) => {
  const [r1, g1, b1] = toRgb(a);
  const [r2, g2, b2] = toRgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `#${[c(r1, r2), c(g1, g2), c(b1, b2)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const rgba = (hex: string, a: number) => {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

export interface PigmentOut {
  solid: string; // fills, bars, dots
  deep: string; // stronger fill / pressed
  tint: string; // wash behind content
  ink: string; // text that sits on tint or surface
}

/** Per-theme output of a pigment. Ink is for text, solid is for fills only. */
export function pig(name: PigmentName, theme: ThemeName): PigmentOut {
  const hex = PIGMENTS[name];
  if (theme === 'day') {
    return {
      solid: hex,
      deep: mix(hex, '#000000', 0.22),
      tint: mix(hex, '#F6F3FA', 0.87),
      ink: mix(hex, '#000000', 0.58),
    };
  }
  return {
    solid: hex,
    deep: mix(hex, '#ffffff', 0.14),
    tint: rgba(hex, 0.17),
    ink: mix(hex, '#ffffff', 0.5),
  };
}

/* ── watch faces ──────────────────────────────────────────────────────── */
export interface Theme {
  name: ThemeName;
  bg: string;
  fg: string;
  fg2: string;
  fg3: string;
  line: string;
  lineIndigo: string;
  surface: string;
  tray: string;
  btnBg: string;
  btnFg: string;
  btnIcon: string;
  highlight: string;
}

export const THEMES: Record<ThemeName, Theme> = {
  day: {
    name: 'day',
    bg: '#F6F3FA',
    fg: '#14123A',
    fg2: 'rgba(20,18,58,0.74)',
    fg3: 'rgba(20,18,58,0.58)',
    line: 'rgba(20,18,58,0.09)',
    lineIndigo: 'rgba(47,63,191,0.24)',
    surface: 'rgba(255,255,255,0.74)',
    tray: 'rgba(47,63,191,0.055)',
    btnBg: '#14123A',
    btnFg: '#F6F3FA',
    btnIcon: 'rgba(255,255,255,0.16)',
    highlight: 'rgba(255,255,255,0.85)',
  },
  night: {
    name: 'night',
    bg: '#14123A',
    fg: '#F5F5F5',
    fg2: 'rgba(245,245,245,0.72)',
    fg3: 'rgba(245,245,245,0.56)',
    line: 'rgba(255,255,255,0.09)',
    lineIndigo: 'rgba(130,148,255,0.28)',
    surface: 'rgba(255,255,255,0.05)',
    tray: 'rgba(255,255,255,0.03)',
    btnBg: '#F5F5F5',
    btnFg: '#14123A',
    btnIcon: 'rgba(8,8,15,0.1)',
    highlight: 'rgba(255,255,255,0.09)',
  },
};

/* ── type, sizes, motion ──────────────────────────────────────────────── */
export const SERIF =
  "'Instrument Serif', 'Tiro Devanagari Hindi', Georgia, serif";
export const SANS = "'Geist', 'Anek Devanagari', system-ui, sans-serif";
export const MONO = "'Geist Mono', ui-monospace, SFMono-Regular, monospace";
export const HINDI_DISPLAY =
  "'Tiro Devanagari Hindi', 'Anek Devanagari', serif";

export const SIZES = {
  square: { w: 240, h: 290 },
  round: { w: 280, h: 280 },
} as const;
export const SAFE = { y: 52, x: 36 } as const;

export const EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];
export const EASE_CSS = 'cubic-bezier(0.32,0.72,0,1)';
export const EASE_BREATH: [number, number, number, number] = [0.37, 0, 0.63, 1];
export const BREATH_SECONDS = 3.8;

/* ── AQI ──────────────────────────────────────────────────────────────── */
export const AQI_SCALE_MAX = 300;
export const AQI_SPECTRUM: PigmentName[] = [
  'neem',
  'haldi',
  'kesar',
  'sindoor',
  'jamun',
  'manjistha',
];

export interface AqiInfo {
  label: string;
  hindi: string;
  pigment: PigmentName;
}
/** US AQI bands, matching the phone UI's aqiTone. */
export function aqiInfo(aqi: number): AqiInfo {
  if (aqi <= 50) return { label: 'Good', hindi: 'अच्छा', pigment: 'neem' };
  if (aqi <= 100) return { label: 'Moderate', hindi: 'मध्यम', pigment: 'haldi' };
  if (aqi <= 150)
    return {
      label: 'Sensitive groups',
      hindi: 'संवेदनशील के लिए अस्वस्थ',
      pigment: 'kesar',
    };
  if (aqi <= 200)
    return { label: 'Unhealthy', hindi: 'अस्वस्थ', pigment: 'sindoor' };
  if (aqi <= 300)
    return { label: 'Very unhealthy', hindi: 'बहुत अस्वस्थ', pigment: 'jamun' };
  return { label: 'Hazardous', hindi: 'ख़तरनाक', pigment: 'manjistha' };
}
export const aqiPos = (aqi: number) =>
  Math.max(0, Math.min(1, aqi / AQI_SCALE_MAX));
export const spectrumGradient = () =>
  `linear-gradient(90deg, ${AQI_SPECTRUM.map((p) => PIGMENTS[p]).join(', ')})`;
