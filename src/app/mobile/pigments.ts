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

export function aqiTone(aqi: number): {
  hue: Hue;
  en: string;
  hi: string;
} {
  if (aqi <= 50) return { hue: 'green', en: 'Good', hi: 'अच्छा' };
  if (aqi <= 100) return { hue: 'yellow', en: 'Moderate', hi: 'मध्यम' };
  if (aqi <= 150)
    return {
      hue: 'orange',
      en: 'Unhealthy for sensitive groups',
      hi: 'संवेदनशील के लिए अस्वस्थ',
    };
  if (aqi <= 200) return { hue: 'red', en: 'Unhealthy', hi: 'अस्वस्थ' };
  if (aqi <= 300)
    return {
      hue: 'purple',
      en: 'Very unhealthy',
      hi: 'बहुत अस्वस्थ',
    };
  return { hue: 'maroon', en: 'Hazardous', hi: 'खतरनाक' };
}
