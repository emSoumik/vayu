export const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

/** Sample comfort score. It blends a real modelled AQI with sample breath and SpO₂ values, so it is shown as Sample. */
export function comfortScore(aqi: number, breath: number, spo2: number) {
  return Math.round(
    clamp(
      100 -
        Math.max(0, aqi - 30) * 0.45 -
        Math.max(0, breath - 16) * 3 -
        Math.max(0, 97 - spo2) * 4,
      0,
      100,
    ),
  );
}

/** Alert kinds the watch can show. `aqi` and `clean` come from real modelled AQI; the rest are previews only. */
export const ALERTS = ['aqi', 'breath', 'spo2', 'clean'] as const;
export type AlertKind = (typeof ALERTS)[number];

/** Why the overlay is on screen: a real threshold crossing, or the studio's preview button. */
export type AlertOrigin = 'live' | 'preview';
export interface ActiveAlert {
  kind: AlertKind;
  origin: AlertOrigin;
  /** Shown under the icon, for example "AQI 112". */
  detail: string;
}
