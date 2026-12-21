export type ChipTone = 'neutral' | 'good' | 'moderate' | 'sensitive' | 'accent';

/** AQI band index (0 good ... 5 hazardous) to chip tone. Never "good" for anything above 50. */
export const toneForBand = (i: number): ChipTone =>
  i <= 0 ? 'good' : i === 1 ? 'moderate' : 'sensitive';

const STOPS = [0, 50, 100, 150, 200, 300, 500];

/** AQI -> 0..1 along six equal-width band segments (readable, not linear in AQI). */
export const aqiPos = (aqi: number) => {
  const a = Math.max(0, Math.min(500, aqi));
  const i = Math.min(5, STOPS.findIndex((s, n) => n > 0 && a <= s) - 1);
  const seg = i < 0 ? 5 : i;
  return (seg + (a - STOPS[seg]) / (STOPS[seg + 1] - STOPS[seg])) / 6;
};
