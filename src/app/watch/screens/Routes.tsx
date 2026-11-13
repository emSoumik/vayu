import React from 'react';
import { Smartphone } from 'lucide-react';
import { useWatch } from '../context';
import {
  Bi,
  Card,
  Chip,
  Reading,
  ScreenTitle,
  WatchScroll,
} from '../primitives';
import { SANS, pig } from '../tokens';
import { formatDistance } from '../../hooks/usePrefs';
import { routeRating } from '../status';
import type { WatchData } from '../useWatchData';

/** Shown on the watch Routes and Navigate screens when the phone has not sent a route. */
export function NoRoute() {
  const { t, theme } = useWatch();
  const neel = pig('neel', theme);
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        padding: '16px 12px',
        borderRadius: 18,
        textAlign: 'center',
        background: t.surface,
        border: `1px dashed ${t.lineIndigo}`,
      }}
    >
      <span style={{ color: neel.ink, display: 'flex' }}>
        <Smartphone size={22} strokeWidth={1.3} aria-hidden="true" />
      </span>
      <span
        style={{ fontFamily: SANS, fontSize: 13, fontWeight: 600, color: t.fg }}
      >
        No route sent yet
      </span>
      <span
        style={{
          fontFamily: SANS,
          fontSize: 11.5,
          lineHeight: 1.4,
          color: t.fg2,
        }}
      >
        Compare routes on your phone, then choose Send to Watch.
      </span>
      <span style={{ fontFamily: SANS, fontSize: 10.5, color: t.fg3 }}>
        फ़ोन पर रास्ता चुनकर भेजें
      </span>
    </div>
  );
}

export function RoutesScreen({ data }: { data: WatchData }) {
  const { theme, round, t } = useWatch();
  const route = data.route;
  const dist = route ? formatDistance(route.km, data.units) : null;
  const rating = route ? routeRating(route) : null;

  return (
    <WatchScroll>
      <ScreenTitle hindi="रास्ते" title="Routes" />
      {route && dist && rating ? (
        <Card selected>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              alignItems: round ? 'center' : 'stretch',
              textAlign: round ? 'center' : 'left',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <Bi en={route.name} hi={`${route.from} → ${route.to}`} />
              <Reading
                value={route.pm25 ?? '—'}
                unit="PM2.5"
                size={22}
                color={pig(route.pm25 == null ? 'neel' : 'mor', theme).ink}
              />
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: round ? 'center' : 'space-between',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  fontFamily: SANS,
                  fontSize: 11,
                  color: pig('neel', theme).ink,
                  fontWeight: 500,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {route.minutes} min · {dist.value} {dist.unit}
              </span>
              <Chip pigment={rating.pigment}>{rating.text}</Chip>
            </div>
            <span style={{ fontFamily: SANS, fontSize: 10.5, color: t.fg3 }}>
              {route.confidenceLabel} · µg/m³ mean along route
            </span>
          </div>
        </Card>
      ) : (
        <NoRoute />
      )}
    </WatchScroll>
  );
}
