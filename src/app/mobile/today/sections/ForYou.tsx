/** The advice strip: walk, windows, mask, sensitive groups, each with its verdict and its own tone. Tapping one moves the highlight and says what to do in one sentence; that sentence opens the full guide. When the air changes the four re-tone and re-word left to right in one ripple. */
import { useId, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronRight, Footprints, Users } from 'lucide-react';
import { useI18n } from '../../../i18n/useI18n';
import { SYS, type Hue } from '../../pigments';
import { Overlay, Tray } from '../../chrome/Tray';
import { SwapText } from '../../chrome/Ui';
import {
  DUR,
  INNER_FILL,
  PRESS,
  PRESS_T,
  SP,
  SPRING,
  TYPE,
  COLORS,
  bodyStyle,
} from '../../theme';
import { useCopy } from '../../copy';
import { GuideList } from './GuideList';
import { MaskIcon, WindowIcon } from './icons';
import { UCOPY } from './forYouCopy';
import {
  SENTENCE,
  SHORT_VERDICT,
  STRIP,
  toneOf,
  verdictOf,
  type StripKey,
  type Tone,
} from './verdict';
import type { Guide } from './guide';

const ICON = {
  size: 22,
  strokeWidth: 1.5,
  color: COLORS.ink2,
  'aria-hidden': true,
} as const;
const inkIcon = (node: ReactNode) => (
  <span style={{ display: 'inline-flex', color: COLORS.ink2 }}>{node}</span>
);
const ICONS: Record<StripKey, ReactNode> = {
  walk: <Footprints {...ICON} />,
  windows: inkIcon(<WindowIcon size={22} />),
  mask: inkIcon(<MaskIcon size={22} />),
  sensitive: <Users {...ICON} />,
};
const DOT = 7;
/** One colour per tone; the tag dot and its soft halo both take it. */
const TONE: Record<Tone, string> = {
  ok: SYS.green,
  warn: SYS.orange,
  bad: SYS.red,
};
/** The tags follow the sky: they change colour over the same beat as the number and the sky, and each one a hair after its neighbour. */
const RIPPLE = DUR.stagger * 1.5;

export interface ForYouProps {
  /** Null = no usable AQI for this hour. */
  guide: Guide | null;
  hue: Hue | null;
  loading: boolean;
  /** Sheet title ("For you right now" / "For you at 7 pm"). */
  title: string;
  /** Label of the cleanest upcoming hour when it is worth airing the room, or null. */
  airOut: string | null;
}

export function ForYou({ guide, hue, loading, title, airOut }: ForYouProps) {
  const { lang, s } = useI18n();
  const t = useCopy(UCOPY);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<StripKey>('walk');
  const pane = useId();
  const reduce = useReducedMotion();
  const label = bodyStyle(lang, TYPE.caption);
  const word = { ...bodyStyle(lang, TYPE.body), fontWeight: 600 };
  const labelLine = TYPE.caption * (lang === 'en' ? 1.5 : 1.65);
  const wordLine = TYPE.body * (lang === 'en' ? 1.5 : 1.65);

  const verdict = verdictOf(guide, chosen);
  const sentence = !verdict
    ? loading
      ? s('loading')
      : t('noAdvice')
    : verdict === 'shut' && airOut
      ? t('sShutUntil', { time: airOut })
      : t(SENTENCE[verdict]);

  return (
    <>
      <div
        role="group"
        aria-label={t('adviceAria')}
        aria-busy={loading || undefined}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          margin: '0 -8px',
          color: COLORS.ink,
          textAlign: 'center',
        }}
      >
        {STRIP.map((k, i) => {
          const v = verdictOf(guide, k);
          const dot =
            v != null && guide ? TONE[toneOf(v, guide.level)] : COLORS.ink3;
          const ripple = i * RIPPLE;
          return (
            <motion.button
              key={k}
              type="button"
              className="app-focus"
              aria-pressed={chosen === k}
              aria-label={v ? `${t(k)}, ${t(SHORT_VERDICT[v])}` : t(k)}
              onClick={() => setChosen(k)}
              whileTap={{ scale: PRESS }}
              transition={PRESS_T}
              style={{
                position: 'relative',
                border: 'none',
                borderRadius: 20,
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                cursor: 'pointer',
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
                display: 'grid',
                justifyItems: 'center',
                alignContent: 'start',
                rowGap: SP.sm,
                minWidth: 0,
                padding: '14px 4px 12px',
              }}
            >
              {chosen === k && (
                <motion.span
                  layoutId={pane}
                  aria-hidden="true"
                  transition={reduce ? { duration: 0 } : SPRING}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 20,
                    background: INNER_FILL,
                  }}
                />
              )}
              {ICONS[k]}
              <span
                style={{
                  ...label,
                  color: COLORS.ink2,
                  lineHeight: `${labelLine}px`,
                }}
              >
                {t(k)}
              </span>
              {loading && !guide ? (
                <span
                  style={{
                    display: 'block',
                    height: 14,
                    width: 48,
                    margin: `${(wordLine - 14) / 2}px 0`,
                    borderRadius: 7,
                    background: INNER_FILL,
                  }}
                />
              ) : (
                <span
                  style={{
                    ...word,
                    display: 'inline-flex',
                    alignItems: 'flex-start',
                    justifyContent: 'center',
                    gap: 6,
                    lineHeight: `${wordLine}px`,
                    textWrap: 'balance',
                  }}
                >
                  {v != null && (
                    <span
                      style={{
                        flexShrink: 0,
                        width: DOT,
                        height: DOT,
                        borderRadius: DOT,
                        marginTop: (wordLine - DOT) / 2,
                        background: dot,
                        boxShadow: `0 0 0 3px ${dot}29`,
                        transition: `background-color 0.28s cubic-bezier(0.23,1,0.32,1) ${ripple}s`,
                      }}
                    />
                  )}
                  {v != null ? (
                    <SwapText id={v} delay={ripple}>
                      {t(SHORT_VERDICT[v])}
                    </SwapText>
                  ) : (
                    <span style={{ color: COLORS.ink3 }}>–</span>
                  )}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
      <motion.button
        type="button"
        className="app-focus"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        whileTap={{ scale: PRESS }}
        transition={PRESS_T}
        style={{
          ...bodyStyle(lang, TYPE.bodyL),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: SP.md,
          width: '100%',
          minHeight: 60,
          marginTop: SP.sm,
          padding: 0,
          border: 'none',
          borderRadius: 12,
          background: 'transparent',
          color: COLORS.ink,
          textAlign: 'start',
          cursor: 'pointer',
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <span aria-live="polite" style={{ minWidth: 0, textWrap: 'pretty' }}>
          <SwapText id={sentence}>{sentence}</SwapText>
        </span>
        <ChevronRight
          size={18}
          color={COLORS.ink2}
          style={{ flex: 'none' }}
          aria-hidden="true"
        />
      </motion.button>
      <Overlay>
        <Tray
          open={open}
          onClose={() => setOpen(false)}
          title={title}
          height={380}
        >
          <GuideList guide={guide} hue={hue} airOut={airOut} />
        </Tray>
      </Overlay>
    </>
  );
}
