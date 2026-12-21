/** Variant U, part 1: the "For you" strip. No card, no heading: four quiet columns (icon, label, verdict with its own tone tag) under the freshness line, parted by hairlines. When the air changes the four tags re-tone and re-word left to right in one ripple. The whole strip is one button; it opens C's full guide in a sheet. */
import { useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Footprints, Users } from 'lucide-react';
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
  TYPE,
  COLORS,
  bodyStyle,
} from '../../theme';
import { useCopy } from '../../copy';
import { GuideList } from './GuideList';
import { MaskIcon, WindowIcon } from './icons';
import { UCOPY } from './forYouCopy';
import {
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
  const label = bodyStyle(lang, TYPE.caption);
  const word = { ...bodyStyle(lang, TYPE.body), fontWeight: 600 };
  const labelLine = TYPE.caption * (lang === 'en' ? 1.5 : 1.65);
  const wordLine = TYPE.body * (lang === 'en' ? 1.5 : 1.65);

  const aria = guide
    ? t('stripAria', {
        walk: t(SHORT_VERDICT[guide.walk]),
        windows: t(SHORT_VERDICT[guide.windows]),
        mask: t(SHORT_VERDICT[guide.mask]),
        sensitive: t(SHORT_VERDICT[guide.sensitive]),
      })
    : loading
      ? s('loading')
      : t('stripNone');

  return (
    <>
      <motion.button
        type="button"
        className="app-focus"
        aria-haspopup="dialog"
        aria-label={aria}
        aria-busy={loading || undefined}
        onClick={() => setOpen(true)}
        whileTap={{ scale: PRESS }}
        transition={PRESS_T}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          columnGap: 0,
          width: '100%',
          minHeight: 44,
          margin: 0,
          padding: `${SP.sm}px 0`,
          border: 'none',
          background: 'transparent',
          color: COLORS.ink,
          font: 'inherit',
          textAlign: 'center',
          cursor: 'pointer',
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent',
          appearance: 'none',
        }}
      >
        {STRIP.map((k, i) => {
          const v = verdictOf(guide, k);
          const dot =
            v != null && guide ? TONE[toneOf(v, guide.level)] : COLORS.ink3;
          const ripple = i * RIPPLE;
          return (
            <span
              key={k}
              aria-hidden="true"
              style={{
                position: 'relative',
                display: 'grid',
                justifyItems: 'center',
                alignContent: 'start',
                rowGap: SP.sm,
                minWidth: 0,
                padding: '0 8px',
              }}
            >
              {i > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 6,
                    bottom: 6,
                    width: 1,
                    background: COLORS.hairline,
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
            </span>
          );
        })}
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
