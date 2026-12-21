/**
 * Today's two-tier headline block (24px lead + 15px detail), matching PullLine below:
 * reserves the resting two-tier height upfront before data loads and ratchets upward only,
 * so FreshnessLine, the tappable ForYou strip, PullLine, and the chart never shift or bounce.
 */
import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Lang } from '../../i18n/useI18n';
import {
  DUR,
  EASE,
  INNER_FILL,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../theme';

const LEAD_SIZE = 24;

export interface HeadlineBlockProps {
  ready: boolean;
  lead: string;
  detail: string | null;
  lang: Lang;
  loadingLabel: string;
  /** Resets the upward height ratchet when switching places so a tall city never leaves dead space under a short one. */
  resetKey?: string;
}

function headlineFloor(lang: Lang): {
  headLineH: number;
  capLineH: number;
  floor: number;
} {
  const en = lang === 'en';
  const headLineH = Math.ceil(LEAD_SIZE * (en ? 1.2 : 1.4));
  const capLineH = Math.ceil(TYPE.body * (en ? 1.5 : 1.65));
  return { headLineH, capLineH, floor: headLineH + SP.xs + capLineH * 2 };
}

/** Keeps at least `floor` and ratchets up to the tallest rendered variant for the active language and place. */
function useStableHeight(scope: string, floor: number) {
  const inner = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState({ scope, h: floor });

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () =>
      setMax((prev) => {
        const h = Math.max(floor, Math.ceil(el.offsetHeight));
        return prev.scope !== scope
          ? { scope, h }
          : h > prev.h
            ? { scope, h }
            : prev;
      });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scope, floor]);

  return {
    inner,
    minHeight: max.scope === scope ? Math.max(floor, max.h) : floor,
  };
}

export function HeadlineBlock({
  ready,
  lead,
  detail,
  lang,
  loadingLabel,
  resetKey = '',
}: HeadlineBlockProps) {
  const reduce = useReducedMotion();
  const { headLineH, capLineH, floor } = headlineFloor(lang);
  const { inner, minHeight } = useStableHeight(`${lang}:${resetKey}`, floor);
  const enter = reduce ? { duration: 0 } : { duration: DUR.swapIn, ease: EASE };
  const exit = reduce ? { duration: 0 } : { duration: DUR.swapOut, ease: EASE };

  return (
    <div style={{ minHeight, minWidth: 0, textAlign: 'start' }}>
      <div ref={inner} style={{ position: 'relative', minWidth: 0 }}>
        {ready ? (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={`${lead}|${detail ?? ''}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0, transition: enter }}
              exit={
                reduce
                  ? { opacity: 0, transition: exit }
                  : { opacity: 0, y: -4, transition: exit }
              }
              style={{ minWidth: 0 }}
            >
              <p
                style={{
                  ...displayStyle(lang, LEAD_SIZE),
                  margin: 0,
                  textWrap: 'pretty',
                  overflowWrap: 'break-word',
                }}
              >
                {lead}
              </p>
              {detail && (
                <p
                  style={{
                    ...bodyStyle(lang, TYPE.body),
                    color: COLORS.ink2,
                    margin: 0,
                    marginBlockStart: SP.xs,
                    textWrap: 'pretty',
                    overflowWrap: 'break-word',
                  }}
                >
                  {detail}
                </p>
              )}
            </motion.div>
          </AnimatePresence>
        ) : (
          <div
            role="status"
            aria-busy="true"
            aria-label={loadingLabel}
            style={{ minHeight: floor }}
          >
            <div
              style={{
                height: headLineH,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  height: 22,
                  width: '84%',
                  borderRadius: 11,
                  background: INNER_FILL,
                }}
              />
            </div>
            {(['92%', '62%'] as const).map((w, idx) => (
              <div
                key={w}
                style={{
                  height: capLineH,
                  marginBlockStart: idx === 0 ? SP.xs : 0,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    height: 14,
                    width: w,
                    borderRadius: 7,
                    background: INNER_FILL,
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
