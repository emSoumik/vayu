/** Colours for text that sits on the sky. */
import { arcText } from '../chrome/skyPalette';
import { useHomeTheme } from '../themes/store';
import { useAtSkyHour } from '../chrome/skyClock';
import { COLORS } from '../theme';

/** Same colour ease the sky uses when its band changes. */
export const COLOR_T = 'color 600ms cubic-bezier(0.23,1,0.32,1)';

/** Ink everywhere; white only where the band's top stop is too dark for ink (same rule as the hour arc). */
export interface Tone {
  ink: string;
  ink2: string;
  shadow: string;
}

export function useTone(aqi: number | null): Tone {
  const theme = useHomeTheme();
  const colour = useAtSkyHour((h) => arcText(aqi, theme, h));
  return colour === '#FFFFFF'
    ? {
        ink: '#FFFFFF',
        ink2: 'rgba(255,255,255,0.94)',
        shadow: '0 1px 2px rgba(10,25,60,0.35)',
      }
    : { ink: COLORS.ink, ink2: 'rgba(16,22,43,0.88)', shadow: 'none' };
}
