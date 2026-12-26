/** The centred paragraph under the number. Key words dark, the rest soft. When it changes, only the words that differ blur out and settle in; the words that stay slide to their new place. */
import { useMemo, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Lang } from '../../../i18n/useI18n';
import { COLORS, INNER_FILL, displayStyle } from '../../theme';
import { srOnly } from '../../chrome/srOnly';
import { plainOf, wordsOf } from './marked';
import { useStableHeight } from './useStableHeight';

const SIZE = 26;
const CALM = [0.3, 0.5, 0.3, 1] as const;
const BLUR = 'blur(8px)';

export function DayParagraph({
  text,
  lang,
  loadingLabel,
  scope,
}: {
  /** Null while loading. */
  text: string | null;
  lang: Lang;
  loadingLabel: string;
  /** The place: a tall paragraph for one city leaves no gap under a short one for another. */
  scope: string;
}) {
  const reduce = useReducedMotion();
  const lineH = Math.round(SIZE * (lang === 'en' ? 1.3 : 1.45));
  const { inner, minHeight } = useStableHeight(`${lang}:${scope}`, lineH * 3);
  const words = useMemo(() => {
    const seen = new Map<string, number>();
    return wordsOf(text ?? '').map((parts) => {
      const word = parts.map((x) => x.text).join('');
      const n = seen.get(word) ?? 0;
      seen.set(word, n + 1);
      return { key: `${word}|${n}`, parts };
    });
  }, [text]);
  const type: CSSProperties = {
    ...displayStyle(lang, SIZE),
    lineHeight: `${lineH}px`,
    margin: 0,
    textAlign: 'center',
    textWrap: 'balance',
    overflowWrap: 'break-word',
  };

  return (
    <div style={{ minHeight, minWidth: 0 }}>
      <div ref={inner} style={{ position: 'relative', minWidth: 0 }}>
        {text == null ? (
          <div role="status" aria-busy="true" aria-label={loadingLabel}>
            {['88%', '96%', '56%'].map((w) => (
              <div
                key={w}
                aria-hidden="true"
                style={{ height: lineH, display: 'grid', placeItems: 'center' }}
              >
                <div
                  style={{
                    height: 20,
                    width: w,
                    borderRadius: 10,
                    background: INNER_FILL,
                  }}
                />
              </div>
            ))}
          </div>
        ) : (
          <>
            <p style={srOnly}>{plainOf(text)}</p>
            <p aria-hidden="true" style={type}>
              <AnimatePresence mode="popLayout">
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
                    style={{ display: 'inline-block', marginInline: '0.12em' }}
                  >
                    {parts.map((x, j) => (
                      <span
                        key={j}
                        style={{
                          color: x.strong ? COLORS.ink : COLORS.ink2,
                          transition: 'color 600ms ease',
                        }}
                      >
                        {x.text}
                      </span>
                    ))}
                  </motion.span>
                ))}
              </AnimatePresence>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
