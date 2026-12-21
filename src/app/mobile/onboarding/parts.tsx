/** Building blocks of the first-run flow (tone, progress, nav buttons, CTA, step header). */
import { type ReactNode, type Ref } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft } from 'lucide-react';
import { useI18n, type Lang } from '../../i18n/useI18n';
import { SwapText } from '../chrome/Ui';
import {
  DUR,
  EASE,
  PRESS,
  PRESS_T,
  SP,
  SPRING,
  TYPE,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../theme';
import { COLOR_T, type Tone } from './tone';

const fadeIn = { opacity: 1, transition: { duration: DUR.swapIn, ease: EASE } };
const fadeOut = {
  opacity: 0,
  transition: { duration: DUR.swapOut, ease: EASE },
};

/** Four thin segments; each fill grows on a spring (scaleX), so it can be interrupted. */
export function ProgressSegments({
  step,
  total,
  tone,
  label,
}: {
  step: number;
  total: number;
  tone: Tone;
  label: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step + 1}
      aria-valuetext={label}
      style={{ display: 'flex', gap: 6, color: tone.ink, transition: COLOR_T }}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{
            position: 'relative',
            width: 28,
            height: 4,
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          <span
            style={{
              position: 'absolute',
              inset: 0,
              background: 'currentColor',
              opacity: 0.2,
            }}
          />
          <motion.span
            initial={false}
            animate={{ scaleX: i <= step ? 1 : 0 }}
            transition={SPRING}
            style={{
              position: 'absolute',
              inset: 0,
              background: 'currentColor',
              opacity: 0.9,
              transformOrigin: 'left center',
            }}
          />
        </span>
      ))}
    </div>
  );
}

/** 44px Liquid Glass round control with specular top edge. */
export function BackButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <motion.button
      type="button"
      className="app-focus app-glass-btn"
      aria-label={label}
      onClick={onClick}
      initial={{ opacity: 0, x: -6 }}
      animate={{ ...fadeIn, x: 0 }}
      exit={{ ...fadeOut, x: -6 }}
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      style={{
        width: 44,
        height: 44,
        padding: 0,
        border: 'none',
        borderRadius: 22,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <ChevronLeft
        size={22}
        strokeWidth={2}
        color={COLORS.ink}
        aria-hidden="true"
      />
    </motion.button>
  );
}

/** Plain text button: leaves setup now and keeps whatever is already chosen. */
export function SkipButton({
  onClick,
  label,
  aria,
  tone,
}: {
  onClick: () => void;
  label: string;
  aria: string;
  tone: Tone;
}) {
  const { lang } = useI18n();
  return (
    <motion.button
      type="button"
      className="app-focus"
      aria-label={aria}
      onClick={onClick}
      initial={{ opacity: 0 }}
      animate={fadeIn}
      exit={fadeOut}
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      style={{
        ...bodyStyle(lang, TYPE.body),
        minHeight: 44,
        minWidth: 44,
        padding: '0 0 0 ' + SP.lg + 'px',
        border: 'none',
        background: 'transparent',
        fontWeight: 600,
        color: tone.ink,
        textShadow: tone.shadow,
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
        transition: COLOR_T,
      }}
    >
      {label}
    </motion.button>
  );
}

/** The one primary action: a 56px ink pill, where the dock sits on the tabs. Solid ink is the only cue. */
export function Cta({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  const { lang } = useI18n();
  return (
    <motion.button
      type="button"
      className="app-focus"
      onClick={onClick}
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      style={{
        ...bodyStyle(lang, TYPE.bodyL),
        width: '100%',
        minHeight: 56,
        padding: '0 ' + SP.xl + 'px',
        border: 'none',
        borderRadius: 28,
        background: COLORS.ink,
        color: COLORS.white,
        fontWeight: 600,
        letterSpacing: lang === 'en' ? '-0.01em' : 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <SwapText id={label}>{label}</SwapText>
    </motion.button>
  );
}

export interface GhostTitle {
  lang: Lang;
  text: string;
}

/** Title (30/600, SwapText on language change) and an optional line under it. `ghosts` are the same title in other languages, laid in the same grid cell and hidden, so a language switch never changes the height. */
export function StepHeader({
  title,
  subtitle,
  tone,
  ghosts,
  headingRef,
  subtitleMinHeight,
  hidden,
}: {
  title: string;
  subtitle?: ReactNode;
  tone: Tone;
  ghosts?: GhostTitle[];
  headingRef?: Ref<HTMLHeadingElement>;
  subtitleMinHeight?: number;
  hidden?: boolean;
}) {
  const { lang } = useI18n();
  // Hidden (a small screen with the keyboard up and every pixel wanted for results): the title stays for screen readers only.
  if (hidden) {
    return (
      <h1
        ref={headingRef}
        tabIndex={-1}
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          margin: -1,
          padding: 0,
          overflow: 'hidden',
          clip: 'rect(0 0 0 0)',
          whiteSpace: 'nowrap',
          border: 0,
          outline: 'none',
        }}
      >
        {title}
      </h1>
    );
  }
  const titleStyle = {
    ...displayStyle(lang, TYPE.title),
    fontSize: 'clamp(24px, 7.2cqi, 30px)',
  };
  return (
    <header>
      <h1
        ref={headingRef}
        tabIndex={-1}
        style={{
          ...titleStyle,
          margin: 0,
          display: 'grid',
          textWrap: 'balance',
          outline: 'none',
          color: tone.ink,
          textShadow: tone.shadow,
          transition: COLOR_T,
        }}
      >
        {ghosts?.map((g) => (
          <span
            key={g.lang}
            aria-hidden="true"
            style={{
              ...displayStyle(g.lang, TYPE.title),
              fontSize: 'clamp(24px, 7.2cqi, 30px)',
              gridArea: '1 / 1',
              visibility: 'hidden',
              color: 'inherit',
            }}
          >
            {g.text}
          </span>
        ))}
        <span style={{ gridArea: '1 / 1' }}>
          <SwapText id={title}>{title}</SwapText>
        </span>
      </h1>
      {subtitle != null && (
        <div
          style={{
            ...bodyStyle(lang, TYPE.body),
            marginTop: SP.sm,
            minHeight: subtitleMinHeight,
            color: tone.ink2,
            textShadow: tone.shadow,
            transition: COLOR_T,
          }}
        >
          {subtitle}
        </div>
      )}
    </header>
  );
}
