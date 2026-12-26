/** A small portrait of the real home sky in one theme, drawn by the same code as the sky itself and at the band of the air right now. Decorative: the row around it carries the name.
 * Until there is a reading (a reload straight into You, or Today still loading) it shows a sample band with no number: the neutral sky would make the three themes look alike. */
import { memo } from 'react';
import { SkyBackdrop } from '../chrome/Sky';
import { skyText } from '../chrome/skyPalette';
import { COLORS, bandIndex } from '../theme';
import { useAtSkyHour } from '../chrome/skyClock';
import type { HomeTheme } from './store';

export const THUMB_W = 56;
export const THUMB_H = 76;
/** Band drawn when there is no reading yet: unhealthy for sensitive groups, where the three themes differ most. */
const SAMPLE_BAND = 2;

function HorizonThumbNumber({ aqi, fluid }: { aqi: number; fluid: boolean }) {
  const color = useAtSkyHour((h) => skyText(aqi, 'horizon', h));
  return (
    <span
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: '27%',
        textAlign: 'center',
        color,
        fontWeight: 600,
        fontSize: fluid ? 30 : 22,
        lineHeight: 1,
        fontVariantNumeric: 'tabular-nums',
        letterSpacing: '-0.02em',
      }}
    >
      {Math.round(aqi)}
    </span>
  );
}

/** Default 56x76. `width`/`height` size it to a column instead (height 'auto' keeps 3:4); `radius` rounds it. */
export const ThemeThumb = memo(function ThemeThumb({
  theme,
  aqi,
  width = THUMB_W,
  height = THUMB_H,
  radius = 14,
}: {
  theme: HomeTheme;
  aqi: number | null;
  width?: number | string;
  height?: number | string;
  radius?: number;
}) {
  const fluid = height === 'auto';
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'relative',
        flexShrink: 0,
        display: 'block',
        width,
        height,
        aspectRatio: fluid ? '3 / 4' : undefined,
        borderRadius: radius,
        overflow: 'hidden',
        background: COLORS.ground,
        boxShadow: 'inset 0 0 0 0.5px rgba(16,22,43,0.14)',
      }}
    >
      <SkyBackdrop
        theme={theme}
        band={aqi == null ? SAMPLE_BAND : bandIndex(aqi)}
        still
      />
      {aqi != null &&
        (theme === 'horizon' ? (
          <HorizonThumbNumber aqi={aqi} fluid={fluid} />
        ) : (
          <span
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '27%',
              textAlign: 'center',
              color: skyText(aqi, theme),
              fontWeight: 600,
              fontSize: fluid ? 30 : 22,
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
            }}
          >
            {Math.round(aqi)}
          </span>
        ))}
    </span>
  );
});
