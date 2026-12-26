export type ChipTone = 'neutral' | 'good' | 'moderate' | 'sensitive' | 'accent';

const STOPS = [0, 50, 100, 150, 200, 300, 500];

/** AQI -> 0..1 along six equal-width band segments (readable, not linear in AQI). */
export const aqiPos = (aqi: number) => {
  const a = Math.max(0, Math.min(500, aqi));
  const i = STOPS.findIndex((s, n) => n > 0 && a <= s) - 1;
  return (i + (a - STOPS[i]) / (STOPS[i + 1] - STOPS[i])) / 6;
};
