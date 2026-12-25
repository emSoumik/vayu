/** Map line hues by absolute PM2.5 band (deep enough to read on the light basemap). */
export const LINE_HUE = {
  green: '#2FA36B',
  yellow: '#D4A514',
  orange: '#E8832E',
  red: '#D9443F',
} as const;
export const ALT_GREY = '#9AA3B5';
export const SLATE = '#6E7191';

/** Hue for a stretch band (matches the map line). */
export const bandHue = (
  band: 'green' | 'yellow' | 'orange' | 'red' | 'slate',
): string => (band === 'slate' ? SLATE : LINE_HUE[band]);

/** Lift for anything floating on the map. */
export const CARD_SHADOW =
  '0 1px 3px rgba(16,22,43,0.08), 0 10px 28px -14px rgba(16,22,43,0.28)';
