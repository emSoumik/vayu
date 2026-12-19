import React from 'react';
import { useWatch } from '../context';
import { Phool } from '../motifs';
import {
  Bar,
  Bezel,
  Chip,
  Group,
  Reading,
  Row,
  ScreenTitle,
  SectionLabel,
  WatchScroll,
} from '../primitives';
import { MONO, SANS, pig } from '../tokens';
import { formatDistance } from '../../hooks/usePrefs';
import type { WatchData } from '../useWatchData';
import { routeRating } from '../status';
import { NoRoute } from './Routes';

/** Route glance: where the phone's chosen route starts and ends, and what is known about its air. Not turn-by-turn. */
export function NavigateScreen({ data }: { data: WatchData }) {
  const { t, theme } = useWatch();
  const route = data.route;
  const neem = pig('neem', theme);
  const kesar = pig('kesar', theme);

  if (!route) {
    return (
      <WatchScroll>
        <ScreenTitle hindi="यात्रा" title="Yatra" />
        <NoRoute />
      </WatchScroll>
    );
  }

  const dist = formatDistance(route.km, data.units);
  const rating = routeRating(route);
  const air = pig(rating.pigment, theme);
  const place = (label: string, name: string, marker: React.ReactNode) => (
    <Row minHeight={54}>
      <span
        style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}
      >
        {marker}
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <span style={{ fontFamily: SANS, fontSize: 10, color: t.fg3 }}>
            {label}
          </span>
          <span
            style={{
              fontFamily: SANS,
              fontSize: 13,
              fontWeight: 500,
              color: t.fg,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {name}
          </span>
        </span>
      </span>
    </Row>
  );

  return (
    <WatchScroll>
      <ScreenTitle hindi="यात्रा" title="Yatra" />
      <Group label="From and to">
        {place(
          'From · से',
          route.from,
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: 999,
              background: neem.solid,
              flexShrink: 0,
            }}
          />,
        )}
        {place(
          'To · तक',
          route.to,
          <span
            style={{
              flexShrink: 0,
              display: 'flex',
              width: 9,
              justifyContent: 'center',
            }}
          >
            <Phool size={13} color={kesar.solid} />
          </span>,
        )}
      </Group>

      <SectionLabel en="Route" hi="मार्ग" />
      <Bezel align="stretch">
        <span
          style={{
            fontFamily: SANS,
            fontSize: 13,
            fontWeight: 600,
            color: t.fg,
          }}
        >
          {route.name}
        </span>
        <div style={{ display: 'flex', gap: 14, marginTop: 8 }}>
          <Reading value={route.minutes} unit="min" size={24} />
          <Reading value={dist.value} unit={dist.unit} size={24} />
        </div>
      </Bezel>

      <SectionLabel en="Air along the route" hi="रास्ते की हवा" />
      <div
        style={{
          padding: '10px 12px 9px',
          borderRadius: 18,
          background: t.surface,
          border: `1px solid ${t.line}`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <Reading
            value={route.pm25 ?? '—'}
            unit="PM2.5 µg/m³"
            size={26}
            color={air.ink}
          />
          <Chip pigment={rating.pigment}>{rating.text}</Chip>
        </div>
        {route.pm25 != null && (
          <div style={{ marginTop: 8 }}>
            <Bar
              ratio={route.pm25 / 60}
              color={air.solid}
              track={t.line}
              height={4}
            />
          </div>
        )}
        <div
          style={{ marginTop: 6, fontFamily: MONO, fontSize: 10, color: t.fg2 }}
        >
          {route.confidenceLabel}
        </div>
      </div>
      <p
        style={{
          margin: 0,
          fontFamily: SANS,
          fontSize: 10.5,
          lineHeight: 1.4,
          color: t.fg3,
          textAlign: 'center',
        }}
      >
        Directions run on your phone. Vayu is not turn-by-turn navigation.
      </p>
    </WatchScroll>
  );
}
