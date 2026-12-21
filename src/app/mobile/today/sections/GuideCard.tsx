/** Variant C: "For you right now". One Card, four rows: icon tile, what, verdict. Hairlines are inset to the text edge (iOS list rhythm); the verdict is a short chip whose dot carries the band hue. */
import type { CSSProperties, ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Footprints, Users, Wind } from 'lucide-react';
import { useI18n } from '../../../i18n/useI18n';
import { SYS, type Hue } from '../../pigments';
import { Card, Chip, SwapText } from '../../chrome/Ui';
import {
  EASE_INOUT,
  INNER_FILL,
  RADIUS,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
} from '../../theme';
import { useCopy } from '../../copy';
import { COPY } from './guideCopy';
import { VERDICT_KEY, type Guide, type Verdict } from './guide';
import { MaskIcon } from './icons';

const TILE = 36;
const ROW_MIN = 60;

/** Neutral fill: a white chip would vanish on a white card. The band hue rides on the dot. */
const CHIP: CSSProperties = {
  background: INNER_FILL,
  border: 'none',
  fontWeight: 600,
  flexShrink: 0,
  transition: 'background-color 300ms cubic-bezier(0.23,1,0.32,1)',
};

function IconTile({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: TILE,
        height: TILE,
        borderRadius: 10,
        background: INNER_FILL,
        display: 'grid',
        placeItems: 'center',
        color: COLORS.ink,
        flexShrink: 0,
      }}
    >
      {children}
    </span>
  );
}

function Row({
  icon,
  label,
  hint,
  first,
  children,
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
  first?: boolean;
  children: ReactNode;
}) {
  const { lang } = useI18n();
  return (
    <li
      style={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: `${TILE}px minmax(0, 1fr) auto`,
        alignItems: 'center',
        columnGap: SP.md,
        minHeight: ROW_MIN,
        padding: `${SP.sm + 2}px 0`,
      }}
    >
      {!first && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: TILE + SP.md,
            right: 0,
            height: 1,
            background: COLORS.hairline,
          }}
        />
      )}
      <IconTile>{icon}</IconTile>
      <span style={{ minWidth: 0 }}>
        <span
          style={{
            display: 'block',
            ...bodyStyle(lang, TYPE.body),
            fontWeight: 500,
          }}
        >
          {label}
        </span>
        {hint && (
          <span
            style={{
              display: 'block',
              ...bodyStyle(lang, TYPE.caption),
              color: COLORS.ink2,
            }}
          >
            {hint}
          </span>
        )}
      </span>
      {children}
    </li>
  );
}

export interface GuideCardProps {
  /** Null while there is no AQI to judge (no data for this hour). */
  guide: Guide | null;
  /** Hue of the hero's AQI band: the dot of every verdict that is not "fine". */
  hue: Hue | null;
  /** Label of the cleanest upcoming hour when it is worth airing the room, or null. */
  airOut: string | null;
}

export function GuideCard({ guide, hue, airOut }: GuideCardProps) {
  const { s } = useI18n();
  const t = useCopy(COPY);
  const dot = guide
    ? guide.level === 'ok'
      ? SYS.green
      : SYS[hue ?? 'orange']
    : COLORS.ink3;

  const verdict = (v: Verdict | null) =>
    v == null ? (
      <Chip style={CHIP}>
        <span role="img" aria-label={s('trNoData')}>
          –
        </span>
      </Chip>
    ) : (
      <Chip style={CHIP}>
        <span
          aria-hidden="true"
          style={{
            width: 8,
            height: 8,
            borderRadius: 8,
            background: dot,
            flexShrink: 0,
            transition: 'background-color 300ms cubic-bezier(0.23,1,0.32,1)',
          }}
        />
        <SwapText id={v}>{t(VERDICT_KEY[v])}</SwapText>
      </Chip>
    );

  const icon = { size: 20, strokeWidth: 1.5, 'aria-hidden': true } as const;
  return (
    <Card style={{ padding: `0 ${SP.lg}px` }}>
      <ul role="list" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        <Row first icon={<Footprints {...icon} />} label={t('walk')}>
          {verdict(guide?.walk ?? null)}
        </Row>
        <Row
          icon={<Wind {...icon} />}
          label={t('windows')}
          hint={
            guide?.windows === 'shut' && airOut
              ? t('airOutAt', { time: airOut })
              : undefined
          }
        >
          {verdict(guide?.windows ?? null)}
        </Row>
        <Row icon={<MaskIcon />} label={t('mask')}>
          {verdict(guide?.mask ?? null)}
        </Row>
        <Row
          icon={<Users {...icon} />}
          label={t('sensitive')}
          hint={t('sensitiveWho')}
        >
          {verdict(guide?.sensitive ?? null)}
        </Row>
      </ul>
    </Card>
  );
}

/** Same geometry as the real rows (tile, two text lines, chip) so nothing moves when the reading lands. */
export function GuideSkeleton({ label }: { label: string }) {
  const reduce = useReducedMotion();
  const bar = (w: number | string, h: number, r = 8) => (
    <span
      style={{
        display: 'block',
        width: w,
        height: h,
        borderRadius: r,
        background: INNER_FILL,
      }}
    />
  );
  return (
    <Card style={{ padding: `0 ${SP.lg}px` }}>
      <motion.div
        role="status"
        aria-busy="true"
        aria-label={label}
        animate={reduce ? undefined : { opacity: [0.55, 0.95, 0.55] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: EASE_INOUT }}
      >
        {[132, 112, 96, 140].map((w, i) => (
          <div
            key={i}
            aria-hidden="true"
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: `${TILE}px minmax(0, 1fr) auto`,
              alignItems: 'center',
              columnGap: SP.md,
              minHeight: ROW_MIN,
              padding: `${SP.sm + 2}px 0`,
            }}
          >
            {i > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 0,
                  left: TILE + SP.md,
                  right: 0,
                  height: 1,
                  background: COLORS.hairline,
                }}
              />
            )}
            <span
              style={{
                display: 'block',
                width: TILE,
                height: TILE,
                borderRadius: 10,
                background: INNER_FILL,
              }}
            />
            <span style={{ display: 'grid', gap: 6 }}>
              {bar(w, 14)}
              {i === 3 && bar(w + 28, 11)}
            </span>
            {bar(i === 2 ? 92 : 72, 28, RADIUS.pill)}
          </div>
        ))}
      </motion.div>
    </Card>
  );
}
