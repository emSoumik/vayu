import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { RefreshCw } from 'lucide-react';
import type { AirPollutant } from '../../components/now/airReading';
import {
  Card,
  CardHeader,
  EASE,
  FONT,
  SYS,
  UI,
  Value,
  Caption,
  Sparkline,
  type Hue,
} from '../ui';
import { pollutantHue } from '../lib/summary';
import { StatusChip, type ChipKind } from './StatusChip';
import { Skeleton } from './Skeleton';

/** Refresh control. 44px hit area; the icon rotates while loading and only dims under reduced motion. */
export function RefreshButton({
  loading,
  onClick,
  label,
}: {
  loading: boolean;
  onClick: () => void;
  label: string;
}) {
  const reduce = useReducedMotion();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-label={label}
      aria-busy={loading}
      title={label}
      className="transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.96]"
      style={{
        width: 44,
        height: 44,
        padding: 0,
        border: 'none',
        background: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        touchAction: 'manipulation',
      }}
    >
      <span
        style={{
          width: 40,
          height: 40,
          borderRadius: 999,
          background: UI.fill,
          color: UI.label,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: loading ? 0.6 : 1,
          transition: 'opacity 200ms ease-out',
        }}
      >
        <motion.span
          data-testid="refresh-icon"
          animate={loading && !reduce ? { rotate: 360 } : { rotate: 0 }}
          transition={
            loading && !reduce
              ? { repeat: Infinity, ease: 'linear', duration: 0.9 }
              : { duration: 0 }
          }
          style={{ display: 'flex' }}
        >
          <RefreshCw size={18} strokeWidth={2.2} />
        </motion.span>
      </span>
    </button>
  );
}

/** Evenly weighted tick labels for the 0-300 AQI scale, placed at their true positions. */
export function ScaleTicks({ max = 300 }: { max?: number }) {
  const ticks = [0, 50, 100, 150, 200, 300];
  return (
    <div
      aria-hidden="true"
      style={{ position: 'relative', height: 14, marginTop: 8 }}
    >
      {ticks.map((n) => (
        <span
          key={n}
          style={{
            position: 'absolute',
            top: 0,
            left: `${(n / max) * 100}%`,
            transform:
              n === 0
                ? 'none'
                : n === max
                  ? 'translateX(-100%)'
                  : 'translateX(-50%)',
            fontFamily: FONT.text,
            fontSize: 11,
            color: UI.label3,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {n}
        </span>
      ))}
    </div>
  );
}

/** Compact PM2.5 / PM10 / NO2 / O3 row with each value against its guide value. */
export function PollutantsRow({ pollutants }: { pollutants: AirPollutant[] }) {
  return (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${pollutants.length}, minmax(0,1fr))`,
          gap: 10,
        }}
      >
        {pollutants.map((p, i) => {
          // The reading maps a missing provider value to 0; a true 0 µg/m³ is not plausible, so show it as unavailable.
          const ok = p.value > 0;
          const ratio = ok ? p.value / p.guide : 0;
          const hue: Hue = pollutantHue(ratio);
          return (
            <div key={p.id} style={{ minWidth: 0 }}>
              <div
                style={{
                  fontFamily: FONT.text,
                  fontSize: 12.5,
                  color: UI.label2,
                  whiteSpace: 'nowrap',
                }}
              >
                {p.label}
              </div>
              <div
                style={{
                  fontFamily: FONT.rounded,
                  fontSize: 18,
                  fontWeight: 700,
                  color: UI.label,
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.25,
                }}
              >
                {ok ? Math.round(p.value) : '—'}
              </div>
              <div
                aria-hidden="true"
                style={{
                  height: 4,
                  borderRadius: 999,
                  background: UI.fill,
                  overflow: 'hidden',
                  margin: '4px 0 3px',
                }}
              >
                {ok && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: Math.min(1, ratio) }}
                    transition={{
                      duration: 0.8,
                      delay: 0.1 + i * 0.05,
                      ease: EASE,
                    }}
                    style={{
                      height: '100%',
                      background: SYS[hue],
                      borderRadius: 999,
                      transformOrigin: 'left',
                    }}
                  />
                )}
              </div>
              <div
                style={{
                  fontFamily: FONT.text,
                  fontSize: 11,
                  color: UI.label3,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                guide {p.guide}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 6 }}>
        <Caption size={11} color={UI.label3}>
          µg/m³ · bar shows the share of the guide value
        </Caption>
      </div>
    </div>
  );
}

export interface PinnedTileProps {
  title: string;
  local: string;
  hue: Hue;
  icon: React.ReactNode;
  value: React.ReactNode;
  unit?: string;
  valueColor?: string;
  note: string;
  data?: number[];
  chip?: ChipKind;
  /** Accessible summary for the whole tile. */
  label: string;
  onClick?: () => void;
  loading?: boolean;
  muted?: boolean;
}

/** Pinned grid tile: title, value, sparkline, provenance chip and a short note. Fixed layout so loading never shifts it. */
export function PinnedTile({
  title,
  local,
  hue,
  icon,
  value,
  unit,
  valueColor,
  note,
  data,
  chip,
  label,
  onClick,
  loading,
  muted,
}: PinnedTileProps) {
  const hasLine = !!data && data.length >= 2;
  return (
    <Card
      onClick={onClick}
      label={label}
      padding={14}
      style={{ height: '100%' }}
    >
      <CardHeader icon={icon} title={title} hue={hue} chevron={!!onClick} />
      <div style={{ marginTop: 10, minHeight: 30 }}>
        {loading ? (
          <Skeleton width={72} height={28} radius={8} />
        ) : (
          <Value value={value} unit={unit} size={30} color={valueColor} />
        )}
      </div>
      <div
        style={{
          fontFamily: FONT.text,
          fontSize: 12.5,
          color: UI.label2,
          marginTop: 3,
        }}
      >
        {local}
      </div>
      <div style={{ marginTop: 10, height: 30, overflow: 'hidden' }}>
        {loading ? (
          <Skeleton height={30} radius={8} />
        ) : hasLine ? (
          <Sparkline
            data={data}
            color={muted ? UI.label3 : SYS[hue]}
            width={140}
            height={30}
          />
        ) : null}
      </div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '4px 6px',
          marginTop: 8,
          minHeight: 20,
        }}
      >
        {chip && <StatusChip kind={chip} />}
        {loading ? (
          <Skeleton width={56} height={12} radius={6} />
        ) : (
          <span
            style={{
              fontFamily: FONT.text,
              fontSize: 12.5,
              color: UI.label2,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {note}
          </span>
        )}
      </div>
    </Card>
  );
}
