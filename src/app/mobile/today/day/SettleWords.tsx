/**
 * Marked text, word by word. When it changes, words found in both lines travel to their new place; the rest blur out and settle in.
 * `wave` sweeps the change through the line in reading order. `travel` takes turns: old words leave, shared words move, new words arrive around them.
 * Its parent must be positioned, since leaving words are lifted out of the line.
 */
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { COLORS } from '../../theme';
import { arcsOf, keyedWords, wordsOf } from './marked';

const OUT = [0.4, 0, 0.6, 1] as const;
const IN = [0.22, 0.8, 0.24, 1] as const;
const GLIDE = [0.45, 0, 0.1, 1] as const;
const WORD_GAP = '0.12em';

export type WordMotion = 'wave' | 'travel';
/** Seconds. `Sweep` is how much later the last word goes than the first, however long the text. */
const TIMING = {
  wave: {
    out: 0.32,
    outSweep: 0.26,
    outY: -7,
    in: 0.62,
    inAfter: 0.22,
    inSweep: 0.36,
    inY: 9,
    glide: 0.6,
    glideAfter: 0.06,
  },
  travel: {
    out: 0.26,
    outSweep: 0.06,
    outY: 0,
    in: 0.6,
    inAfter: 0.28,
    inSweep: 0.3,
    inY: 5,
    glide: 0.75,
    glideAfter: 0.08,
  },
} as const;

export function SettleWords({
  text,
  first = true,
  soft = COLORS.ink2,
  how = 'wave',
  tail,
}: {
  text: string;
  /** False: the words are simply there at first, and only move when they change. */
  first?: boolean;
  /** Colour of the words that are not marked. */
  soft?: string;
  how?: WordMotion;
  /** Follows the last word, and moves with it. */
  tail?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const words = useMemo(() => keyedWords(text), [text]);
  const T = TIMING[how];
  // Words that swap order go around each other: the one heading right over, the other under.
  const order = useRef<string[]>([]);
  const arcs = useMemo(
    () =>
      arcsOf(
        order.current,
        words.map((w) => w.key),
      ),
    [words],
  );
  useEffect(() => {
    order.current = words.map((w) => w.key);
  }, [words]);
  // At first there is nothing to wait for.
  const begun = useRef(false);
  useEffect(() => {
    begun.current = true;
  }, []);
  const after = begun.current ? T.inAfter : 0;
  const away = (y: number) =>
    reduce ? { opacity: 0 } : { opacity: 0, y, filter: 'blur(9px)' };
  return (
    <AnimatePresence mode="popLayout" initial={first}>
      {words.map(({ key, parts }, i) => {
        const at = i / words.length;
        return (
          <motion.span
            key={key}
            layout={reduce ? false : 'position'}
            initial={away(T.inY)}
            animate={{
              ...(reduce
                ? { opacity: 1 }
                : { opacity: 1, y: 0, filter: 'blur(0px)' }),
              transition: reduce
                ? { duration: 0.15 }
                : { duration: T.in, delay: after + at * T.inSweep, ease: IN },
            }}
            exit={{
              ...away(T.outY),
              transition: reduce
                ? { duration: 0.1 }
                : { duration: T.out, delay: at * T.outSweep, ease: OUT },
            }}
            transition={{
              layout: { duration: T.glide, delay: T.glideAfter, ease: GLIDE },
            }}
            style={{ display: 'inline-block', marginInline: WORD_GAP }}
          >
            <Word
              parts={parts}
              soft={soft}
              arc={arcs.get(key) ?? 0}
              turn={text}
              after={T.glideAfter}
              glide={T.glide}
              still={!!reduce}
            />
          </motion.span>
        );
      })}
      {tail && (
        <motion.span
          key="tail|"
          layout={reduce ? false : 'position'}
          initial={false}
          transition={{
            layout: { duration: T.glide, delay: T.glideAfter, ease: GLIDE },
          }}
          style={{ display: 'inline-block' }}
        >
          {tail}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** One word. If it changes capitals or punctuation on the way, it does so mid-flight; if it must pass another word, it goes around it. */
function Word({
  parts,
  soft,
  arc,
  turn,
  after,
  glide,
  still,
}: {
  parts: ReturnType<typeof keyedWords>[number]['parts'];
  soft: string;
  /** Px it steps aside, up or down, halfway. */
  arc: number;
  /** Changes with the line. */
  turn: string;
  after: number;
  glide: number;
  still: boolean;
}) {
  const word = parts.map((x) => x.text).join('');
  const [spelt, setSpelt] = useState({ word, before: null as string | null });
  if (spelt.word !== word) setSpelt({ word, before: spelt.word });
  const box = useRef<HTMLSpanElement>(null);
  const now = useRef<HTMLSpanElement>(null);
  const was = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!arc || still) return;
    box.current?.animate?.(
      [
        { transform: 'none', easing: 'ease-out' },
        {
          transform: `translateY(${arc}px)`,
          offset: 0.4,
          easing: 'ease-in-out',
        },
        { transform: 'none' },
      ],
      { duration: glide * 1000, delay: after * 1000 },
    );
  }, [turn, arc, after, glide, still]);
  useLayoutEffect(() => {
    if (spelt.before == null || still) return;
    const how = {
      duration: glide * 450,
      delay: (after + glide * 0.15) * 1000,
      fill: 'backwards' as const,
    };
    now.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], how);
    was.current?.animate?.([{ opacity: 1 }, { opacity: 0 }], how);
  }, [spelt, after, glide, still]);

  return (
    <span ref={box} style={{ display: 'inline-block', position: 'relative' }}>
      <span ref={now}>
        {parts.map((x, j) => (
          <span
            key={j}
            style={{
              color: x.strong ? COLORS.ink : soft,
              transition: 'color 700ms ease',
            }}
          >
            {x.text}
          </span>
        ))}
      </span>
      {spelt.before != null && (
        <span
          ref={was}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            opacity: 0,
            whiteSpace: 'nowrap',
            color: parts[0]?.strong ? COLORS.ink : soft,
          }}
        >
          {spelt.before}
        </span>
      )}
    </span>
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
