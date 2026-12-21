/** Variant A, part 1: the pull-line. "Cleanest 7 to 9 pm" in the same 24/600 voice as the headline above it (the hours in ink, the lead word receding), with one caption underneath. It words the same window the chart brackets, so the two always agree. */
import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Lang } from '../../../i18n/useI18n';
import type { Vars } from '../../../i18n/translate';
import type { AirSeriesState, SeriesView } from '../../../lib/air/airSeries';
import { useCopy } from '../../copy';
import {
  DUR,
  EASE,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../../theme';
import type { BottomProps } from './types';
import { LEDGER_COPY, type LedgerKey } from './ledgerCopy';
import { Skel } from './Skel';
import { TREND_KEY, pickOutlook, windowTimes, type Outlook } from './window';

const SIZE = 24;
const lead = { color: COLORS.ink2, fontWeight: 500 } as const;
const time = { color: COLORS.ink, fontWeight: 600 } as const;

export function PullLine({
  status,
  view,
  lang,
  s,
}: {
  status: AirSeriesState['status'];
  view: SeriesView | null;
  lang: Lang;
  s: BottomProps['s'];
}) {
  const t = useCopy(LEDGER_COPY);
  const reduce = useReducedMotion();
  const { inner, minHeight } = useRatchet(lang);
  if (status === 'error') return null; // the chart says so once; no second message here

  const en = lang === 'en';
  // One line of sentence plus the caption: the skeleton takes the same room so nothing moves when the words arrive.
  const lineH = Math.round(SIZE * (en ? 1.2 : 1.4));
  const captionH = Math.round(TYPE.body * (en ? 1.5 : 1.65));
  const outlook = view ? pickOutlook(view) : null;
  const line =
    view && outlook ? describe(view.timeZone, outlook, lang, t) : null;
  // A window that barely beats a typical hour says so; otherwise the caption is the recent trend (left out when unknown).
  const caption =
    outlook?.kind === 'window' && outlook.worth !== 'clear'
      ? t(outlook.worth)
      : view && view.trend !== 'unknown'
        ? s(TREND_KEY[view.trend])
        : null;
  const motionIn = reduce
    ? { duration: 0 }
    : { duration: DUR.swapIn, ease: EASE };
  const motionOut = reduce
    ? { duration: 0 }
    : { duration: DUR.swapOut, ease: EASE };

  return (
    <div style={{ minHeight }}>
      <div ref={inner} style={{ position: 'relative' }}>
        {line ? (
          <>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p
                key={line.id}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0, transition: motionIn }}
                exit={{ opacity: 0, y: reduce ? 0 : -4, transition: motionOut }}
                style={{
                  ...displayStyle(lang, SIZE),
                  margin: 0,
                  textWrap: 'balance',
                }}
              >
                {line.time ? (
                  <>
                    <span style={lead}>{line.pre}</span>
                    <span style={time}>{line.time}</span>
                    <span style={lead}>{line.post}</span>
                  </>
                ) : (
                  <span style={lead}>{t('none')}</span>
                )}
              </motion.p>
            </AnimatePresence>
            {caption && (
              <p
                style={{
                  ...bodyStyle(lang, TYPE.body),
                  margin: `${SP.xs}px 0 0`,
                  color: COLORS.ink2,
                }}
              >
                {caption}
              </p>
            )}
          </>
        ) : (
          <div
            role="status"
            aria-busy="true"
            aria-label={s('loading')}
            style={{ height: lineH + SP.xs + captionH }}
          >
            <Skel
              h={22}
              w="72%"
              r={11}
              style={{
                margin: `${Math.round((lineH - 22) / 2)}px 0 ${SP.xs + Math.round((captionH - 14) / 2)}px`,
              }}
            />
            <Skel h={14} w="30%" r={7} />
          </div>
        )}
      </div>
    </div>
  );
}

/** A height that only grows: the block keeps the room of the longest sentence it has shown, so the switch and chart below never jump back when the words get shorter. Starts over when the language changes. */
function useRatchet(lang: Lang) {
  const inner = useRef<HTMLDivElement>(null);
  const [min, setMin] = useState({ lang, h: 0 });
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () =>
      setMin((m) => {
        const h = Math.ceil(el.offsetHeight);
        return m.lang !== lang ? { lang, h } : h > m.h ? { lang, h } : m;
      });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [lang]);
  return { inner, minHeight: min.lang === lang ? min.h : 0 };
}

/** The three pieces of the sentence: text before the hours, the hours, text after. No hours means the calm "no clear best time" line. */
function describe(
  timeZone: string,
  o: Outlook,
  lang: Lang,
  t: (key: LedgerKey, vars?: Vars) => string,
) {
  if (o.kind === 'none') return { id: 'none', pre: '', time: '', post: '' };
  const { a, b } = windowTimes(o.from, o.to, timeZone, lang);
  const phrase =
    o.when === 'now'
      ? t('phNow', { b })
      : o.when === 'tomorrow'
        ? t('phTomorrow', { a, b })
        : t('phRange', { a, b });
  // The raw template keeps {time}: split on it so each language can put the hours where its grammar wants them.
  const [pre, post = ''] = t('best').split('{time}');
  return { id: `${o.when}-${o.from}`, pre, time: phrase, post };
}
