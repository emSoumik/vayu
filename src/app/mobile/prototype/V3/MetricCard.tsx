/** PROTOTYPE (throwaway): a metric card. A label and a caption over a big value, a quiet AQI-coloured track with a marker at the value, and a footer with the band's face and a status word. Cards are white on the tinted paper with a hairline. */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../../../i18n/useI18n';
import { BandFace } from './BandFace';
import { AQI_STRIP, EASE_INOUT, RADIUS, SP, SPRING_V3, TYPE, V3, bodyStyle, displayStyle } from './theme';
import { SwapText } from './Ui';

/** [band, end as a share of the track]: the track is drawn in these bands, each blending into the next. */
export type Segment = readonly [band: number, end: number];
/** The US AQI scale up to 300 (above that the marker sits at the end). */
export const AQI_SEGMENTS: readonly Segment[] = [[0, 50 / 300], [1, 100 / 300], [2, 150 / 300], [3, 200 / 300], [4, 1]];
/** A pollutant at 0 to 2x its guide value. */
export const SHARE_SEGMENTS: readonly Segment[] = [[0, 0.25], [1, 0.5], [2, 0.75], [3, 1]];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const TRACK_H = 8;
const MARK = 10;
export const CARD_FILL = V3.white;
const FOOT_FILL = 'rgba(16,22,43,0.04)';

function gradient(segs: readonly Segment[]): string {
  let from = 0;
  const stops = segs.map(([b, end]) => {
    const mid = ((from + end) / 2) * 100;
    from = end;
    return `${AQI_STRIP[b]} ${mid.toFixed(1)}%`;
  });
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

export interface MetricCardProps {
  label: string;
  /** A short line under the label; the slot is always reserved so cards in a row line up. */
  caption?: string;
  value: ReactNode;
  unit?: string;
  /** Where the value sits on the track, 0 to 1. Null draws a plain track (no reading). */
  pos: number | null;
  segments: readonly Segment[];
  band: number;
  statusLabel: string;
  strong?: boolean;
}

/** Heights are fixed so a picked day or a late reading never moves what is below. */
export function MetricCard({ label, caption, value, unit, pos, segments, band, statusLabel, strong }: MetricCardProps) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const read = () => setW(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const p = pos == null ? 0 : clamp01(pos);
  const tr = reduce ? { duration: 0 } : SPRING_V3;
  const grad = gradient(segments);
  return (
    <div role="group" aria-label={label} style={{ background: CARD_FILL, border: `1px solid ${V3.hairline}`, borderRadius: RADIUS.tile, overflow: 'hidden', display: 'grid', gridTemplateRows: 'auto 1fr auto', minWidth: 0 }}>
      <div style={{ padding: SP.lg, minWidth: 0 }}>
        <div style={{ ...bodyStyle(lang, TYPE.body), lineHeight: 1.3, fontWeight: strong ? 600 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</div>
        <div style={{ ...bodyStyle(lang, TYPE.caption), lineHeight: lang === 'en' ? '18px' : '22px', minHeight: lang === 'en' ? 18 : 22, color: V3.ink2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{caption ?? ''}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: SP.xs, marginTop: SP.sm, minHeight: 44, whiteSpace: 'nowrap' }}>
          <span style={{ ...displayStyle(lang, 34, 500), lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>{value}</span>
          {unit && <span style={{ ...bodyStyle(lang, TYPE.caption), color: V3.ink2 }}>{unit}</span>}
        </div>
        <div style={{ marginTop: SP.md }}>
          <div ref={trackRef} aria-hidden="true" style={{ position: 'relative', height: TRACK_H, borderRadius: TRACK_H }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: TRACK_H, background: pos == null ? FOOT_FILL : grad, opacity: pos == null ? 1 : 0.32 }} />
            {pos != null && (
              <motion.div
                initial={false}
                animate={{ clipPath: `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0 round ${TRACK_H}px)` }}
                transition={tr}
                style={{ position: 'absolute', inset: 0, borderRadius: TRACK_H, background: grad }}
              />
            )}
          </div>
          <div aria-hidden="true" style={{ position: 'relative', height: MARK + 2 }}>
            {pos != null && (
              <motion.svg
                width={MARK}
                height={MARK}
                viewBox="0 0 10 10"
                initial={false}
                animate={{ x: p * w - MARK / 2 }}
                transition={tr}
                style={{ position: 'absolute', left: 0, top: 3, display: 'block' }}
              >
                <path d="M5 1.2 L9 8.4 H1 Z" fill={V3.ink} stroke={V3.ink} strokeWidth="1.6" strokeLinejoin="round" />
              </motion.svg>
            )}
          </div>
        </div>
      </div>
      <div style={{ alignSelf: 'end', display: 'flex', alignItems: 'center', gap: SP.sm, minHeight: 44, padding: `${SP.sm}px ${SP.lg}px`, background: FOOT_FILL }}>
        <BandFace band={band} size={18} />
        <span style={{ ...bodyStyle(lang, 14), fontWeight: 500, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <SwapText id={statusLabel}>{statusLabel}</SwapText>
        </span>
      </div>
    </div>
  );
}

/** Same footprint as a card, for the moment before a reading lands. */
export function MetricCardSkeleton({ height = 198 }: { height?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      animate={reduce ? undefined : { opacity: [0.55, 0.95, 0.55] }}
      transition={{ duration: 1.8, repeat: Infinity, ease: EASE_INOUT }}
      style={{ height, borderRadius: RADIUS.tile, background: CARD_FILL, border: `1px solid ${V3.hairline}` }}
    />
  );
}
