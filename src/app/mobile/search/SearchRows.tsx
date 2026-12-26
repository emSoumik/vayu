import { Check } from 'lucide-react';
/** Building blocks of the place search: rows, skeletons, section heads, notices. Rows are plain text on the sheet (no cards, no leading icons); the AQI is the only colour. */
import { type CSSProperties, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import { matchRange } from '../../lib/geo/match';
import {
  AQI_STRIP,
  EASE,
  INNER_FILL,
  SP,
  TYPE,
  COLORS,
  bandIndex,
  bodyStyle,
  displayStyle,
} from '../theme';
import { BandFace } from '../chrome/BandFace';
import { srOnly } from '../chrome/srOnly';

/** Name with the part the user typed in heavier weight (weight, not colour). */
export function Highlighted({ text, query }: { text: string; query: string }) {
  const hit = matchRange(text, query);
  // A name typed out in full has nothing left to point at: all of it in bold would only look heavy.
  if (!hit || (hit[0] === 0 && hit[1] >= text.length)) return <>{text}</>;
  return (
    <>
      {text.slice(0, hit[0])}
      <span style={{ fontWeight: 600 }}>{text.slice(hit[0], hit[1])}</span>
      {text.slice(hit[1])}
    </>
  );
}

/** The level's face and the number on a patch of its colour. The number and the hidden label carry the meaning. */
export function AqiBadge({ aqi, label }: { aqi: number; label: string }) {
  const { lang } = useI18n();
  const hue = AQI_STRIP[bandIndex(aqi)];
  return (
    <span
      style={{
        ...bodyStyle(lang, TYPE.body),
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        flexShrink: 0,
        minWidth: 66,
        height: 32,
        boxSizing: 'border-box',
        padding: '0 12px 0 5px',
        borderRadius: 16,
        background: `linear-gradient(90deg, color-mix(in srgb, ${hue} 52%, #fff), color-mix(in srgb, ${hue} 18%, #fff))`,
        fontWeight: 600,
        lineHeight: 1,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <BandFace band={bandIndex(aqi)} size={22} />
      <span aria-hidden="true">{aqi}</span>
      <span style={srOnly}>{label}</span>
    </span>
  );
}

/** A small placeholder where an AQI is about to land (keeps the row from shifting). */
export function AqiPending() {
  return (
    <span
      aria-hidden="true"
      className="place-search-pulse"
      style={{
        width: 34,
        height: 14,
        borderRadius: 7,
        background: INNER_FILL,
        flexShrink: 0,
      }}
    />
  );
}

export interface RowProps {
  id: string;
  /** Icon tile before the text (place kind). */
  leading?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  trailing?: ReactNode;
  /** keyboard highlight */
  active?: boolean;
  /** the place in use now: tinted row, bold name, check after the name */
  current?: boolean;
  /** screen-reader word for current, e.g. "Current" */
  currentLabel?: string;
  /** shown from an earlier query while the next one loads */
  stale?: boolean;
  first?: boolean;
  /** only the first render of a result set staggers in */
  enter?: { index: number } | null;
  reduce?: boolean;
  onPick: () => void;
}

/** One selectable row of a listbox. Uses CSS :active so iOS pointercancel mid-scroll always clears the highlight. */
export function PlaceRow({
  id,
  leading,
  title,
  sub,
  trailing,
  active,
  current,
  currentLabel,
  stale,
  first,
  enter,
  reduce,
  onPick,
}: RowProps) {
  const { lang } = useI18n();
  const fill: CSSProperties = {
    position: 'absolute',
    top: 2,
    bottom: 2,
    left: 0,
    right: 0,
    borderRadius: 14,
    background: INNER_FILL,
    pointerEvents: 'none',
  };
  return (
    <motion.div
      id={id}
      role="option"
      aria-selected={!!active}
      tabIndex={-1}
      className="place-search-row"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPick}
      initial={enter && !reduce ? { opacity: 0, y: 6 } : false}
      animate={{
        opacity: stale ? 0.5 : 1,
        y: 0,
        transition: {
          duration: 0.22,
          ease: EASE,
          delay: enter ? Math.min(enter.index, 4) * 0.03 : 0,
        },
      }}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: SP.md,
        minHeight: 60,
        boxSizing: 'border-box',
        padding: `${SP.sm + 2}px 12px`,
        cursor: 'pointer',
        touchAction: 'pan-y',
        WebkitTapHighlightColor: 'transparent',
        color: COLORS.ink,
        ...bodyStyle(lang, TYPE.bodyL),
      }}
    >
      {!first && !current && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 12,
            right: 12,
            height: 'var(--border-hairline, 1px)',
            background: COLORS.hairline,
            pointerEvents: 'none',
          }}
        />
      )}
      {current && (
        <span
          aria-hidden="true"
          style={{ ...fill, background: 'rgba(47,111,219,0.08)' }}
        />
      )}
      <span
        aria-hidden="true"
        className="place-search-hover"
        style={{ ...fill, opacity: active && !current ? 1 : 0 }}
      />
      <span aria-hidden="true" className="place-search-press" style={fill} />
      {leading && (
        <span
          style={{
            position: 'relative',
            display: 'inline-flex',
            flexShrink: 0,
          }}
        >
          {leading}
        </span>
      )}
      <span
        className="place-search-body"
        style={{ position: 'relative', flex: 1, minWidth: 0, display: 'block' }}
      >
        <span
          style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}
        >
          <span
            style={{
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontWeight: current ? 600 : undefined,
            }}
          >
            {title}
          </span>
          {current && (
            <>
              <Check
                size={16}
                strokeWidth={2.25}
                color={COLORS.accent}
                aria-hidden="true"
                style={{ flexShrink: 0 }}
              />
              {currentLabel && (
                <span
                  style={{
                    position: 'absolute',
                    width: 1,
                    height: 1,
                    overflow: 'hidden',
                    clip: 'rect(0 0 0 0)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {currentLabel}
                </span>
              )}
            </>
          )}
        </span>
        {sub != null && sub !== '' && (
          <span
            style={{
              display: 'flex',
              gap: SP.sm,
              ...bodyStyle(lang, TYPE.caption),
              color: COLORS.ink2,
            }}
          >
            {sub}
          </span>
        )}
      </span>
      {trailing && (
        <span
          style={{
            position: 'relative',
            display: 'inline-flex',
            alignItems: 'center',
            gap: SP.md,
            flexShrink: 0,
          }}
        >
          {trailing}
        </span>
      )}
    </motion.div>
  );
}

/** A saved city as a small patch of its own sky: the colour of its air, its name and its number. */
export function PlaceTile({
  id,
  title,
  sub,
  aqi,
  pending,
  aqiLabel,
  active,
  current,
  currentLabel,
  onPick,
}: {
  id: string;
  title: string;
  sub: string;
  aqi: number | null;
  pending: boolean;
  aqiLabel: string;
  active: boolean;
  current: boolean;
  currentLabel: string;
  onPick: () => void;
}) {
  const { lang } = useI18n();
  const hue = aqi == null ? null : AQI_STRIP[bandIndex(aqi)];
  const clip: CSSProperties = {
    display: 'block',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  };
  return (
    <div
      id={id}
      role="option"
      aria-selected={active}
      tabIndex={-1}
      className="place-search-row"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPick}
      style={{
        position: 'relative',
        minWidth: 0,
        height: 104,
        boxSizing: 'border-box',
        padding: '12px 14px',
        borderRadius: 20,
        overflow: 'hidden',
        cursor: 'pointer',
        touchAction: 'pan-y',
        WebkitTapHighlightColor: 'transparent',
        color: COLORS.ink,
        // The app's own horizon: blue above, the colour of its air below.
        background: hue
          ? `linear-gradient(180deg, #C3D2F1 0%, color-mix(in srgb, ${hue} 26%, #F6E9E4) 48%, color-mix(in srgb, ${hue} 62%, #fff) 100%)`
          : INNER_FILL,
        boxShadow: active ? `inset 0 0 0 2px ${COLORS.ink}` : undefined,
      }}
    >
      <span
        className="place-search-body"
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          minWidth: 0,
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ ...clip, ...bodyStyle(lang, 16), fontWeight: 600 }}>
            {title}
          </span>
          {current && (
            <Check
              size={15}
              strokeWidth={2.5}
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            />
          )}
          {current && <span style={srOnly}>{currentLabel}</span>}
        </span>
        <span style={{ ...clip, ...bodyStyle(lang, 12), color: COLORS.ink2 }}>
          {sub}
        </span>
        <span
          style={{
            ...displayStyle(lang, 28, 600),
            marginTop: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {aqi != null ? (
            <>
              <span aria-hidden="true">{aqi}</span>
              <span style={srOnly}>{aqiLabel}</span>
              <BandFace band={bandIndex(aqi)} size={26} />
            </>
          ) : pending ? (
            <AqiPending />
          ) : null}
        </span>
      </span>
    </div>
  );
}

/** Same geometry as PlaceRow, so nothing moves when real rows arrive. */
export function SkeletonRows({
  count,
  label,
}: {
  count: number;
  label: string;
}) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="place-search-pulse"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: SP.md,
            minHeight: 60,
            boxSizing: 'border-box',
            padding: `${SP.sm + 2}px 12px`,
            borderTop: i
              ? `var(--border-hairline, 1px) solid ${COLORS.hairline}`
              : undefined,
            animationDelay: `${i * 120}ms`,
          }}
        >
          <div style={{ flex: 1, display: 'grid', gap: 8 }}>
            <div
              style={{
                height: 16,
                width: `${58 - i * 12}%`,
                borderRadius: 8,
                background: INNER_FILL,
              }}
            />
            <div
              style={{
                height: 12,
                width: `${38 + i * 6}%`,
                borderRadius: 6,
                background: INNER_FILL,
              }}
            />
          </div>
          <div
            style={{
              height: 14,
              width: 34,
              borderRadius: 7,
              background: INNER_FILL,
            }}
          />
        </div>
      ))}
    </div>
  );
}

/** Small section title above a list (13/600 ink2) with an optional text action at the end. */
export function SectionHead({
  id,
  children,
  action,
}: {
  id: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const { lang } = useI18n();
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: SP.md,
        minHeight: 20,
        margin: `${SP.lg}px 0 4px`,
        padding: '0 12px',
      }}
    >
      <h3
        id={id}
        style={{
          margin: 0,
          ...bodyStyle(lang, TYPE.caption),
          fontWeight: 600,
          color: COLORS.ink2,
        }}
      >
        {children}
      </h3>
      {action}
    </div>
  );
}
