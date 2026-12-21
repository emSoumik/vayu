import type { AirPollutant } from '../../../components/now/airReading';

export const hasValue = (p: AirPollutant) =>
  typeof p.value === 'number' && Number.isFinite(p.value);
export const ratioOf = (p: AirPollutant) =>
  hasValue(p) && p.guide > 0 ? (p.value as number) / p.guide : 0;

/** The pollutant furthest above its guide value (the first one on a tie); none when nothing has a reading. */
export function driverId(pols: AirPollutant[]): AirPollutant['id'] | null {
  let best: AirPollutant | null = null;
  for (const p of pols)
    if (ratioOf(p) > 0 && (!best || ratioOf(p) > ratioOf(best))) best = p;
  return best?.id ?? null;
}

/** Share of the guide value -> band 0 to 4. */
export const bandOfShare = (ratio: number) =>
  ratio < 0.5 ? 0 : ratio < 1 ? 1 : ratio < 1.5 ? 2 : ratio < 2.5 ? 3 : 4;
