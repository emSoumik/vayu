/** Variant U, part 4: "In the air". The three pollutants that are not the main driver (the driver already has its tile), as one row of three columns on the paper: name, value and unit, and a 3px bar of the value against its guide. No boxes, no notes. */
import { useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { AirPollutant } from '../../../components/now/airReading';
import { useI18n } from '../../../i18n/useI18n';
import { useCopy } from '../../copy';
import {
  DUR,
  EASE,
  INNER_FILL,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../../theme';
import { SectionLabel } from '../../chrome/Ui';
import {
  isMeasured,
  ratioColor,
  ratioOf,
  shareOfGuide,
} from './pollutantModel';
import { useDrawn } from './tileUtils';
import { UCOPY } from './forYouCopy';

const BAR_H = 3;
const TRACK = 'rgba(16,22,43,0.08)';

function Bar({ share, color }: { share: number; color: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const drawn = useDrawn(ref);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        height: BAR_H,
        borderRadius: BAR_H,
        background: TRACK,
        overflow: 'hidden',
      }}
    >
      <motion.div
        initial={false}
        animate={{ scaleX: drawn ? share : 0 }}
        transition={
          reduce ? { duration: 0 } : { duration: DUR.roll, ease: EASE }
        }
        style={{
          height: '100%',
          width: '100%',
          transformOrigin: 'left center',
          borderRadius: BAR_H,
          background: color,
        }}
      />
    </div>
  );
}

export function InAir({
  rest,
  loading,
}: {
  rest: readonly AirPollutant[] | null;
  loading: boolean;
}) {
  const { lang, s } = useI18n();
  const t = useCopy(UCOPY);
  const cols = rest ? rest.slice(0, 3) : null;
  const line = (size: number) => size * (lang === 'en' ? 1.5 : 1.65);
  const head = (
    <SectionLabel style={{ margin: `0 0 ${SP.md}px` }}>
      {t('inAir')}
    </SectionLabel>
  );
  const grid = {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    columnGap: SP.lg,
    margin: 0,
    padding: 0,
    listStyle: 'none',
  } as const;

  if (loading || !cols)
    return (
      <section>
        {head}
        <div
          role="status"
          aria-busy="true"
          aria-label={s('loading')}
          style={grid}
        >
          {[0, 1, 2].map((n) => (
            <div key={n} aria-hidden="true">
              <div
                style={{
                  height: line(TYPE.caption),
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <span
                  style={{
                    width: 44,
                    height: 12,
                    borderRadius: 6,
                    background: INNER_FILL,
                  }}
                />
              </div>
              <div
                style={{
                  height: 24,
                  marginTop: 2,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <span
                  style={{
                    width: 62,
                    height: 20,
                    borderRadius: 8,
                    background: INNER_FILL,
                  }}
                />
              </div>
              <div
                style={{
                  height: BAR_H,
                  borderRadius: BAR_H,
                  background: TRACK,
                  marginTop: SP.sm,
                }}
              />
            </div>
          ))}
        </div>
      </section>
    );

  return (
    <section>
      {head}
      <ul role="list" style={grid}>
        {cols.map((p) => {
          const has = isMeasured(p);
          const ratio = ratioOf(p);
          const aria = has
            ? `${p.label}, ${Math.round(p.value)} ${p.unit}, ${t('guideBar', { share: Math.round((ratio ?? 0) * 100) })}`
            : `${p.label}, ${s('trNoData')}`;
          return (
            <li key={p.id} style={{ minWidth: 0 }}>
              <span role="img" aria-label={aria} style={{ display: 'block' }}>
                <div
                  style={{
                    ...bodyStyle(lang, TYPE.caption),
                    color: COLORS.ink2,
                  }}
                >
                  {p.label}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    flexWrap: 'wrap',
                    columnGap: 3,
                    marginTop: 2,
                  }}
                >
                  <span style={{ ...displayStyle(lang, 20), lineHeight: 1.2 }}>
                    {has ? Math.round(p.value) : '–'}
                  </span>
                  {has && (
                    <span
                      style={{ ...bodyStyle(lang, 12), color: COLORS.ink2 }}
                    >
                      {p.unit}
                    </span>
                  )}
                </div>
                <div style={{ marginTop: SP.sm }}>
                  <Bar
                    share={shareOfGuide(ratio)}
                    color={ratio != null ? ratioColor(ratio) : TRACK}
                  />
                </div>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
