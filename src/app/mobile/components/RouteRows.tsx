import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  MapPinOff,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import {
  Button,
  Caption,
  EASE,
  EASE_CSS,
  FONT,
  SYS,
  TEXT,
  Tile,
  UI,
  Value,
  rgba,
  type Hue,
} from '../ui';
import type { RouteOption } from '../../lib/routes';
import { formatDistance, formatPm25 } from '../../utils/routes';
import {
  SLATE,
  detourLabel,
  evidenceChip,
  isUnrated,
  pm25Tone,
  routeBadges,
  routeTileHue,
  toneFill,
  toneText,
  type ChipTone,
  type StatusKind,
} from '../lib/routes-view';

export function Chip({
  tone,
  children,
}: {
  tone: ChipTone;
  children: ReactNode;
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '2px 8px',
        borderRadius: 999,
        background: rgba(toneFill(tone), 0.14),
        color: toneText(tone),
        fontFamily: FONT.text,
        fontSize: 12,
        fontWeight: 600,
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
}

function RouteTile({
  tone,
  size = 36,
  children,
}: {
  tone: ChipTone;
  size?: number;
  children: ReactNode;
}) {
  if (tone !== 'slate')
    return (
      <Tile hue={tone as Hue} size={size}>
        {children}
      </Tile>
    );
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.27,
        background: SLATE.fill,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {children}
    </span>
  );
}

interface RouteOptionRowProps {
  route: RouteOption;
  routes: readonly RouteOption[];
  index: number;
  selected: boolean;
  onSelect: () => void;
  onKeyNav: (direction: 1 | -1) => void;
  icon: ReactNode;
}

/** One alternative in the radio group. Honest about what is measured, modelled or unrated. */
export function RouteOptionRow({
  route,
  routes,
  index,
  selected,
  onSelect,
  onKeyNav,
  icon,
}: RouteOptionRowProps) {
  const reduced = useReducedMotion();
  const unrated = isUnrated(route);
  const tone = routeTileHue(route);
  const pmTone = pm25Tone(route.pollution.pm25);
  const badges = routeBadges(route, routes);
  const chip = evidenceChip(route);
  const detour = detourLabel(route, routes);
  const counts = route.pollution;

  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay: Math.min(index, 3) * 0.05,
        ease: EASE,
      }}
    >
      <div
        role="radio"
        aria-checked={selected}
        tabIndex={selected ? 0 : -1}
        data-route-row={route.id}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect();
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
            e.preventDefault();
            onKeyNav(1);
          } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onKeyNav(-1);
          }
        }}
        className="transition-colors duration-300 active:bg-[rgba(80,70,140,0.12)]"
        style={{
          padding: '12px 16px',
          cursor: 'pointer',
          touchAction: 'manipulation',
          minHeight: 76,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <RouteTile tone={tone}>{icon}</RouteTile>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '2px 6px',
              }}
            >
              <span
                style={{
                  fontFamily: FONT.text,
                  fontSize: 17,
                  fontWeight: 600,
                  color: UI.label,
                  minWidth: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '100%',
                }}
              >
                {route.name}
              </span>
              {badges.map((b) => (
                <Chip key={b.id} tone={b.tone}>
                  {b.label}
                </Chip>
              ))}
              {unrated && <Chip tone="slate">Unrated</Chip>}
            </div>
            <div
              style={{
                fontFamily: FONT.text,
                fontSize: 14,
                color: UI.label2,
                marginTop: 2,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <span style={{ color: toneText(pmTone), fontWeight: 600 }}>
                {unrated
                  ? 'Air rating unavailable'
                  : formatPm25(route.pollution.pm25)}
              </span>
              {' · '}
              {formatDistance(route.distanceKm)}
            </div>
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <Value
              value={Math.max(1, Math.round(route.durationMinutes))}
              unit="min"
              size={22}
            />
            <div
              style={{
                fontFamily: FONT.text,
                fontSize: 13,
                color: detour === 'Fastest' ? TEXT.blue : UI.label2,
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              }}
            >
              {detour}
            </div>
          </div>
          <span
            aria-hidden="true"
            style={{
              width: 22,
              height: 22,
              borderRadius: 999,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: selected ? SYS.blue : 'transparent',
              boxShadow: selected ? 'none' : `inset 0 0 0 1.5px ${UI.label3}`,
              transition: `background-color 300ms ${EASE_CSS}`,
            }}
          >
            {selected && <Check size={14} strokeWidth={3} color="#fff" />}
          </span>
        </div>
        <AnimatePresence initial={false}>
          {selected && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: reduced ? 0 : 0.4, ease: EASE }}
              style={{ overflow: 'hidden' }}
            >
              <div
                style={{
                  paddingLeft: 48,
                  paddingTop: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  alignItems: 'flex-start',
                }}
              >
                <Chip tone={chip.tone}>{chip.label}</Chip>
                {unrated ? (
                  <Caption size={13}>
                    No air readings cover this road, so it is not ranked and is
                    never called clean. Time and distance are still real.
                  </Caption>
                ) : (
                  <Caption size={13}>
                    {counts.observedSampleCount} observed ·{' '}
                    {counts.modelledSampleCount} modelled ·{' '}
                    {counts.unratedSampleCount} unrated of {counts.sampleCount}{' '}
                    samples along the road. A route-level estimate, not a
                    street-level measurement.
                  </Caption>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/** Loading placeholders with the same box as a collapsed route row, so the list does not jump. */
export function RouteSkeletonRow() {
  return (
    <div
      aria-hidden="true"
      style={{
        padding: '12px 16px',
        minHeight: 76,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <span
        className="vr-skel"
        style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0 }}
      />
      <div
        style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}
      >
        <span className="vr-skel" style={{ height: 17, width: '62%' }} />
        <span className="vr-skel" style={{ height: 14, width: '80%' }} />
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          alignItems: 'flex-end',
        }}
      >
        <span className="vr-skel" style={{ height: 22, width: 52 }} />
        <span className="vr-skel" style={{ height: 13, width: 70 }} />
      </div>
      <span
        className="vr-skel"
        style={{ width: 22, height: 22, borderRadius: 999 }}
      />
    </div>
  );
}

/** Designed card for non-happy states, in place of the route list. */
export function RouteStatusCard({
  kind,
  title,
  body,
  onRetry,
}: {
  kind: StatusKind;
  title: string;
  body: string;
  onRetry?: () => void;
}) {
  const hue: Hue =
    kind === 'error' ? 'orange' : kind === 'offline' ? 'indigo' : 'blue';
  const Icon =
    kind === 'error' ? AlertTriangle : kind === 'offline' ? WifiOff : MapPinOff;
  return (
    <div
      role={kind === 'empty' ? 'status' : 'alert'}
      style={{
        padding: '18px 16px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <Tile hue={hue} size={36}>
          <Icon size={18} strokeWidth={2.2} aria-hidden="true" />
        </Tile>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontFamily: FONT.text,
              fontSize: 17,
              fontWeight: 600,
              color: UI.label,
              textWrap: 'balance',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontFamily: FONT.text,
              fontSize: 14,
              color: UI.label2,
              marginTop: 4,
              lineHeight: 1.45,
              textWrap: 'pretty',
              overflowWrap: 'anywhere',
            }}
          >
            {body}
          </div>
        </div>
      </div>
      {onRetry && (
        <div style={{ alignSelf: 'flex-start' }}>
          <Button
            variant="tinted"
            hue="blue"
            small
            onClick={onRetry}
            icon={<RefreshCw size={16} strokeWidth={2.4} aria-hidden="true" />}
          >
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
