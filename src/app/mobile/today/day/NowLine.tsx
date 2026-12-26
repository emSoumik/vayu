/** When only now can be described: one line that moves through what is true right now, its words settling into the next. Tapping it opens the plan sheet. */
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import type { Lang } from '../../../i18n/useI18n';
import { COLORS, bodyStyle, displayStyle } from '../../theme';
import { boxOf, LINE_SIZE, type LineBox } from './lineBox';
import { plainOf } from './marked';
import { SettleWords } from './SettleWords';
import type { StretchText } from './words';

/** Time to read two short lines. */
const READ_MS = 4600;

export function NowLine({
  lines,
  playable,
  lang,
  onOpen,
}: {
  lines: StretchText[];
  playable: boolean;
  lang: Lang;
  onOpen: (from: LineBox) => void;
}) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(0);
  const [seen, setSeen] = useState(false);
  const n = lines.length;
  const i = index % n;

  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), {
      threshold: 0.6,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playable || !seen || reduce || n < 2) return;
    const timer = window.setTimeout(() => setIndex(i + 1), READ_MS);
    return () => window.clearTimeout(timer);
  }, [playable, seen, reduce, n, i]);

  const lineH = Math.round(LINE_SIZE * (lang === 'en' ? 1.18 : 1.36));
  const { title, advice } = lines[i];
  return (
    <button
      ref={root}
      type="button"
      className="app-focus"
      aria-haspopup="dialog"
      // Every line at once, so nothing changes under a screen reader.
      aria-label={lines
        .map((l) => `${plainOf(l.title)}. ${l.advice}`)
        .join(' ')}
      onClick={(e) => onOpen(boxOf(e.currentTarget))}
      style={{
        display: 'block',
        width: '100%',
        minHeight: 44,
        padding: '6px 0',
        border: 'none',
        borderRadius: 12,
        background: 'transparent',
        color: COLORS.ink,
        textAlign: 'center',
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <span
        style={{
          ...displayStyle(lang, LINE_SIZE),
          display: 'block',
          position: 'relative',
          lineHeight: `${lineH}px`,
          textWrap: 'balance',
        }}
      >
        <SettleWords text={title} first={false} />
      </span>
      <span
        style={{
          ...bodyStyle(lang, 15),
          display: 'block',
          position: 'relative',
          paddingTop: 3,
          textWrap: 'balance',
        }}
      >
        <SettleWords text={advice} first={false} soft={COLORS.ink} />
        <ChevronRight
          size={15}
          strokeWidth={2}
          aria-hidden="true"
          style={{
            display: 'inline',
            verticalAlign: '-2px',
            marginLeft: 2,
            opacity: 0.6,
          }}
        />
      </span>
    </button>
  );
}
