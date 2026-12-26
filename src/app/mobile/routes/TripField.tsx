/** The trip in one line, start to destination, each end tappable; swap at the end. The marks are the map's own. */
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeftRight } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { SwapText } from '../chrome/Ui';
import { COLORS, INNER_FILL, SPRING, TYPE, bodyStyle } from '../theme';
import { usePress } from './usePress';

type End = 'start' | 'end';

function EndButton({
  which,
  name,
  onPick,
}: {
  which: End;
  name: string;
  onPick: (which: End) => void;
}) {
  const { s, lang } = useI18n();
  const press = usePress();
  // "My location · Kengeri": the first half says it; the whole name is on the map and in the label.
  const short = which === 'start' ? name.split(' · ')[0] : name;
  return (
    <motion.button
      type="button"
      onClick={() => onPick(which)}
      {...press}
      aria-haspopup="dialog"
      aria-label={`${s(which === 'start' ? 'routeFrom' : 'routeTo')} ${name}`}
      className="app-focus"
      style={{
        ...bodyStyle(lang, TYPE.body),
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        flex: which === 'start' ? '0 1 auto' : '1 1 0',
        maxWidth: which === 'start' ? '44%' : undefined,
        minWidth: 0,
        height: 48,
        padding: which === 'start' ? '0 8px 0 14px' : '0 8px',
        border: 'none',
        background: 'transparent',
        color: COLORS.ink,
        fontWeight: which === 'end' ? 600 : 500,
        textAlign: 'start',
        cursor: 'pointer',
        touchAction: 'manipulation',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 11,
          height: 11,
          flexShrink: 0,
          boxSizing: 'border-box',
          ...(which === 'start'
            ? { borderRadius: 11, border: '3px solid ' + COLORS.ink }
            : { borderRadius: 3, background: COLORS.ink }),
        }}
      />
      <span
        style={{
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        <SwapText
          id={short}
          style={{
            display: 'block',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {short}
        </SwapText>
      </span>
    </motion.button>
  );
}

export function TripField({
  origin,
  destination,
  onPick,
  onSwap,
}: {
  origin: string;
  destination: string;
  onPick: (which: End) => void;
  onSwap: () => void;
}) {
  const { s } = useI18n();
  const press = usePress();
  const reduce = useReducedMotion();
  const [swaps, setSwaps] = useState(0);
  return (
    <div
      role="group"
      aria-label={s('rtFromGroup')}
      style={{
        display: 'flex',
        alignItems: 'center',
        background: INNER_FILL,
        borderRadius: 16,
      }}
    >
      <EndButton which="start" name={origin} onPick={onPick} />
      <EndButton which="end" name={destination} onPick={onPick} />
      <motion.button
        type="button"
        aria-label={s('rtSwapLabel')}
        onClick={() => {
          setSwaps((n) => n + 1);
          onSwap();
        }}
        {...press}
        className="app-focus"
        style={{
          width: 48,
          height: 48,
          flexShrink: 0,
          border: 'none',
          background: 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          touchAction: 'manipulation',
        }}
      >
        <motion.span
          initial={false}
          animate={{ rotate: swaps * 180 }}
          transition={reduce ? { duration: 0 } : SPRING}
          style={{ display: 'flex' }}
        >
          <ArrowLeftRight size={17} color={COLORS.ink2} aria-hidden="true" />
        </motion.span>
      </motion.button>
    </div>
  );
}
