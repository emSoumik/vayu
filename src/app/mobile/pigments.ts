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
