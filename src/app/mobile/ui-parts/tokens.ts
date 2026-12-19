import { useLanguage } from '../../context/LanguageContext';

/* ── Indic pigment palette (see docs/design/INDIC_THEME.md) ─────────────
 * Keys keep their historical names so components stay stable; values are
 * saturated Indic pigments held in hot/cool contrast and tied together by gold.
 *   red=sindoor  orange=kesar  yellow=haldi  green=neem  mint=mor (peacock)
 *   teal=deep mor  cyan=neel light  blue=neel (indigo dye)  indigo=raat-neel
 *   purple=jamun  pink=rani  maroon=manjistha  gold=sona (ornament only)
 */
/** Fills, charts and icons. */
export const SYS = {
  red: '#E0301E',
  orange: '#FF8A00',
  yellow: '#F5B700',
  green: '#22A04B',
  mint: '#00A39A',
  teal: '#008F8A',
  cyan: '#2A8FE0',
  blue: '#2F3FBF',
  indigo: '#3B2F9E',
  purple: '#7A2F9A',
  pink: '#E3197E',
  maroon: '#7A1F3D',
  gold: '#C9971C',
} as const;
export type Hue = keyof typeof SYS;

/** Text-safe variants, ≥4.5:1 on white and on the chuna ground. */
export const TEXT: Record<Hue, string> = {
  red: '#B8210F',
  orange: '#B85A00',
  yellow: '#8A6100',
  green: '#1B7A3A',
  mint: '#00716C',
  teal: '#00716C',
  cyan: '#0B5FA8',
  blue: '#2431A0',
  indigo: '#2E2580',
  purple: '#66247F',
  pink: '#B80F62',
  maroon: '#7A1F3D',
  gold: '#7A5A00',
};

export const UI = {
  /** chuna: cool lilac-tinted lime-wash ground */
  bg: '#F6F3FA',
  card: '#FFFFFF',
  label: '#14123A',
  label2: 'rgba(32,28,78,0.72)',
  label3: 'rgba(32,28,78,0.5)',
  sep: 'rgba(32,28,78,0.12)',
  fill: 'rgba(80,70,140,0.12)',
  fill2: 'rgba(80,70,140,0.08)',
  tint: SYS.mint,
  tintText: TEXT.mint,
  /** sona hairline used to tie hot and cool pairs */
  gold: SYS.gold,
};

/** Continuous AQI spectrum (neem → haldi → kesar → sindoor → jamun → manjistha). */
export const AQI_SPECTRUM = `linear-gradient(90deg, ${SYS.green} 0%, ${SYS.yellow} 25%, ${SYS.orange} 50%, ${SYS.red} 75%, ${SYS.purple} 90%, ${SYS.maroon} 100%)`;

/** Faint kolam dot grid for washes; always under 6% ink. */
export const KOLAM_BG = `radial-gradient(circle at 1px 1px, ${'rgba(47,63,191,0.10)'} 1px, transparent 1.4px) 0 0 / 14px 14px`;

export const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const FONT = {
  text: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Geist', 'Noto Sans Devanagari', 'Noto Sans Kannada', system-ui, sans-serif",
  display:
    "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Geist', 'Noto Sans Devanagari', 'Noto Sans Kannada', system-ui, sans-serif",
  rounded:
    "ui-rounded, 'SF Pro Rounded', -apple-system, BlinkMacSystemFont, 'Geist', system-ui, sans-serif",
};

export const EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];
export const EASE_CSS = 'cubic-bezier(0.32,0.72,0,1)';

export function aqiTone(aqi: number): {
  hue: Hue;
  en: string;
  hi: string;
  kn: string;
} {
  if (aqi <= 50) return { hue: 'green', en: 'Good', hi: 'अच्छा', kn: 'ಉತ್ತಮ' };
  if (aqi <= 100)
    return { hue: 'yellow', en: 'Moderate', hi: 'मध्यम', kn: 'ಮಧ್ಯಮ' };
  if (aqi <= 150)
    return {
      hue: 'orange',
      en: 'Unhealthy for sensitive groups',
      hi: 'संवेदनशील के लिए अस्वस्थ',
      kn: 'ಸೂಕ್ಷ್ಮರಿಗೆ ಅನಾರೋಗ್ಯಕರ',
    };
  if (aqi <= 200)
    return { hue: 'red', en: 'Unhealthy', hi: 'अस्वस्थ', kn: 'ಅನಾರೋಗ್ಯಕರ' };
  if (aqi <= 300)
    return {
      hue: 'purple',
      en: 'Very unhealthy',
      hi: 'बहुत अस्वस्थ',
      kn: 'ತುಂಬಾ ಅನಾರೋಗ್ಯಕರ',
    };
  return { hue: 'maroon', en: 'Hazardous', hi: 'खतरनाक', kn: 'ಅಪಾಯಕಾರಿ' };
}

export const scoreHue = (s: number): Hue =>
  s >= 70 ? 'green' : s >= 50 ? 'orange' : 'red';

export function useT() {
  const { lang } = useLanguage();
  const k = lang === 'kn';
  return { k, t: (hi: string, kn: string) => (k ? kn : hi) };
}
