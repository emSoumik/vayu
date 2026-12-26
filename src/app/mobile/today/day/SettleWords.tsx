/** Marked text, word by word. When it changes, only the words that differ blur out and settle in; the words that stay slide to their new place. Its parent must be positioned, since leaving words are lifted out of the line. */
import { useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { COLORS } from '../../theme';
import { wordsOf } from './marked';

const CALM = [0.3, 0.5, 0.3, 1] as const;
const BLUR = 'blur(8px)';
const WORD_GAP = '0.12em';

export function SettleWords({
  text,
  first = true,
  soft = COLORS.ink2,
}: {
  text: string;
  /** False: the words are simply there at first, and only move when they change. */
  first?: boolean;
  /** Colour of the words that are not marked. */
  soft?: string;
}) {
  const reduce = useReducedMotion();
  const words = useMemo(() => {
    const seen = new Map<string, number>();
    return wordsOf(text).map((parts) => {
      const word = parts.map((x) => x.text).join('');
      const n = seen.get(word) ?? 0;
      seen.set(word, n + 1);
      return { key: `${word}|${n}`, parts };
    });
  }, [text]);
  return (
    <AnimatePresence mode="popLayout" initial={first}>
      {words.map(({ key, parts }, i) => (
        <motion.span
          key={key}
          layout={reduce ? false : 'position'}
          initial={{ opacity: 0, filter: reduce ? 'none' : BLUR }}
          animate={{
            opacity: 1,
            filter: reduce ? 'none' : 'blur(0px)',
            transition: reduce
              ? { duration: 0.15 }
              : {
                  duration: 0.5,
                  // The last word starts within a quarter second, however long the text.
                  delay: (i / words.length) * 0.24,
                  ease: CALM,
                },
          }}
          exit={{
            opacity: 0,
            filter: reduce ? 'none' : BLUR,
            transition: { duration: reduce ? 0.1 : 0.24, ease: CALM },
          }}
          transition={{ layout: { duration: 0.5, ease: CALM } }}
          style={{ display: 'inline-block', marginInline: WORD_GAP }}
        >
          {parts.map((x, j) => (
            <span
              key={j}
              style={{
                color: x.strong ? COLORS.ink : soft,
                transition: 'color 600ms ease',
              }}
            >
              {x.text}
            </span>
          ))}
        </motion.span>
      ))}
    </AnimatePresence>
  );
}

/** The same words standing still, taking exactly the same room. */
export function StillWords({ text }: { text: string }) {
  return wordsOf(text).map((parts, i) => (
    <span key={i} style={{ display: 'inline-block', marginInline: WORD_GAP }}>
      {parts.map((x) => x.text).join('')}
    </span>
  ));
}
