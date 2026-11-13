import React from 'react';
import { motion } from 'motion/react';
import { ShieldAlert } from 'lucide-react';
import { useWatch } from '../context';
import {
  Bar,
  Bezel,
  Chip,
  Group,
  Reading,
  Row,
  ScreenTitle,
  WatchScroll,
} from '../primitives';
import {
  EASE,
  MONO,
  SANS,
  SERIF,
  aqiInfo,
  aqiPos,
  pig,
  rgba,
  spectrumGradient,
} from '../tokens';
import type { WatchData } from '../useWatchData';
import { STATUS_PIGMENT } from '../status';

export function AirScreen({ data }: { data: WatchData }) {
  const { t, theme, round, inner, reduced } = useWatch();
  const { air } = data;
  const aqi = air.aqi;
  const info = aqi == null ? null : aqiInfo(aqi);
  const pigment = info?.pigment ?? 'neel';
  const p = pig(pigment, theme);
  const sindoor = pig('kesar', theme);
  const plateInner = inner - 6 - 28; // tray + plate padding
  const markerX = aqi == null ? 0 : aqiPos(aqi) * plateInner;

  return (
    <WatchScroll>
      <ScreenTitle hindi="हवा" title="Air" />
      <Bezel pigment={pigment} align={round ? 'center' : 'stretch'}>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 6,
            justifyContent: round ? 'center' : 'flex-start',
          }}
        >
          <span
            style={{
              fontFamily: SERIF,
              fontSize: 60,
              lineHeight: 0.95,
              color: p.ink,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
            }}
          >
            {aqi ?? '—'}
          </span>
          <span
            style={{
              fontFamily: MONO,
              fontSize: 10.5,
              color: p.ink,
              opacity: 0.8,
            }}
          >
            AQI
          </span>
        </div>
        <div
          style={{
            marginTop: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          <span
            style={{
              fontFamily: SANS,
              fontSize: 14,
              fontWeight: 600,
              color: p.ink,
            }}
          >
            {info?.label ??
              (air.status === 'loading' ? 'Loading…' : 'No reading')}
          </span>
          <span
            style={{
              fontFamily: SANS,
              fontSize: 11.5,
              color: p.ink,
              opacity: 0.82,
            }}
          >
            {info?.hindi ?? ' '}
          </span>
        </div>
        <div style={{ marginTop: 8 }}>
          <Chip pigment={STATUS_PIGMENT[air.status]}>
            {air.statusLabel} · {data.placeName}
          </Chip>
        </div>
        <div
          role="img"
          aria-label={
            aqi == null
              ? 'AQI scale, no reading'
              : `AQI ${aqi} on a scale from good to hazardous`
          }
          style={{
            position: 'relative',
            marginTop: 12,
            height: 14,
            width: '100%',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 4,
              height: 6,
              borderRadius: 999,
              background: spectrumGradient(),
            }}
          />
          {aqi != null && (
            <motion.div
              initial={false}
              animate={{ x: markerX }}
              transition={{ duration: reduced ? 0 : 0.9, ease: EASE }}
              style={{
                position: 'absolute',
                left: -7,
                top: 0,
                width: 14,
                height: 14,
              }}
            >
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 999,
                  background: theme === 'day' ? '#fff' : '#F5F5F5',
                  border: `2px solid ${p.deep}`,
                  boxShadow: '0 1px 4px rgba(0,0,0,0.25)',
                }}
              />
            </motion.div>
          )}
        </div>
      </Bezel>

      {aqi != null && aqi > 100 && (
        <div
          role="note"
          style={{
            display: 'flex',
            gap: 9,
            alignItems: 'center',
            padding: '9px 12px',
            borderRadius: 16,
            background: sindoor.tint,
            border: `1px solid ${rgba(sindoor.solid, 0.3)}`,
            color: sindoor.ink,
            textAlign: 'left',
          }}
        >
          <ShieldAlert size={18} strokeWidth={1.3} style={{ flexShrink: 0 }} />
          <span
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontFamily: SANS,
              lineHeight: 1.3,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 600 }}>
              Air is poor outside
            </span>
            <span style={{ fontSize: 10.5, opacity: 0.85 }}>
              बाहर हवा ख़राब है
            </span>
          </span>
        </div>
      )}

      <Group label="Pollutants">
        {air.pollutants.length === 0 && (
          <Row minHeight={48}>
            <span style={{ fontFamily: SANS, fontSize: 12, color: t.fg2 }}>
              No pollutant values yet
            </span>
          </Row>
        )}
        {air.pollutants.map((q) => {
          const ratio = q.value == null ? 0 : q.value / q.guide;
          const c = pig(
            q.value == null
              ? 'neel'
              : ratio < 0.5
                ? 'neem'
                : ratio < 0.75
                  ? 'haldi'
                  : ratio < 1
                    ? 'kesar'
                    : 'sindoor',
            theme,
          );
          return (
            <Row key={q.id} minHeight={48}>
              <div
                style={{
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  }}
                >
                  <span
                    style={{
                      fontFamily: SANS,
                      fontSize: 12.5,
                      fontWeight: 500,
                      color: t.fg,
                    }}
                  >
                    {q.label}
                  </span>
                  <Reading
                    value={q.value == null ? '—' : Math.round(q.value)}
                    unit={q.unit}
                    size={16}
                    color={c.ink}
                  />
                </div>
                <Bar ratio={ratio} color={c.solid} track={t.line} />
              </div>
            </Row>
          );
        })}
      </Group>
    </WatchScroll>
  );
}
